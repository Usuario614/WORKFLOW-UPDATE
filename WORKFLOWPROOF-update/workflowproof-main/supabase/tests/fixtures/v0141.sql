-- WorkflowProof free-account foundation.
-- Run this entire script in Supabase Dashboard -> SQL Editor.
-- No workflow JSON is uploaded. Only the audit report and its findings are saved.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  free_scans_remaining integer not null default 2 check (free_scans_remaining between 0 and 2),
  created_at timestamptz not null default now()
);

create table if not exists public.scan_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workflow_name text not null,
  file_name text not null,
  score integer not null,
  report jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists scan_reports_user_created_idx
  on public.scan_reports (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.scan_reports enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can read own scan reports" on public.scan_reports;
create policy "Users can read own scan reports"
  on public.scan_reports for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own scan reports" on public.scan_reports;
create policy "Users can insert own scan reports"
  on public.scan_reports for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own scan reports" on public.scan_reports;
create policy "Users can delete own scan reports"
  on public.scan_reports for delete
  using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, free_scans_remaining)
  values (new.id, 2)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created_workflowproof on auth.users;
create trigger on_auth_user_created_workflowproof
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill accounts that existed before this schema was installed.
insert into public.profiles (id, free_scans_remaining)
select id, 2 from auth.users
on conflict (id) do nothing;

-- One atomic operation: decrement a free credit and save the report in the same
-- database transaction. A failed insert rolls back the decrement automatically.
create or replace function public.save_scan_report(
  p_workflow_name text,
  p_file_name text,
  p_score integer,
  p_report jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining integer;
  saved_report_id uuid;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  update public.profiles
     set free_scans_remaining = free_scans_remaining - 1
   where id = auth.uid()
     and free_scans_remaining > 0
  returning free_scans_remaining into remaining;

  if remaining is null then
    raise exception 'NO_FREE_SCANS';
  end if;

  insert into public.scan_reports (user_id, workflow_name, file_name, score, report)
  values (auth.uid(), p_workflow_name, p_file_name, p_score, p_report)
  returning id into saved_report_id;

  return jsonb_build_object('remaining', remaining, 'report_id', saved_report_id);
end;
$$;

revoke all on function public.save_scan_report(text, text, integer, jsonb) from public;
grant execute on function public.save_scan_report(text, text, integer, jsonb) to authenticated;

grant select on public.profiles to authenticated;
grant select, delete on public.scan_reports to authenticated;


-- v0.14.1: subscription foundation and consent-based lead intake.
-- This prepares storage only; it does not activate automatic billing.
begin;

alter table public.profiles
  add column if not exists plan text not null default 'free',
  add column if not exists subscription_status text not null default 'inactive',
  add column if not exists subscription_expires_at timestamptz,
  add column if not exists billing_customer_id text,
  add column if not exists agency_name text,
  add column if not exists agency_logo_url text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'workflowproof_profile_plan') then
    alter table public.profiles add constraint workflowproof_profile_plan check (plan in ('free','agency_pro','team_ci'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workflowproof_subscription_status') then
    alter table public.profiles add constraint workflowproof_subscription_status check (subscription_status in ('inactive','trialing','active','past_due','canceled','unpaid','paused','incomplete','incomplete_expired'));
  end if;
end $$;

-- Neither user-editable auth metadata nor a client redirect may set paid rights.
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update on public.scan_reports from anon, authenticated;
drop policy if exists "Users can insert own scan reports" on public.scan_reports;

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (length(email) between 3 and 254),
  requested_plan text not null default 'agency_pro' check (requested_plan in ('agency_pro','team_ci')),
  consent_at timestamptz not null default now(),
  privacy_version text not null default '2026-12-17',
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;
revoke all on public.waitlist from public, anon, authenticated;

create or replace function public.join_agency_waitlist(p_email text, p_consent boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare clean_email text := lower(btrim(p_email));
begin
  if p_consent is distinct from true or clean_email is null or length(clean_email) > 254
     or clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'INVALID_WAITLIST_REQUEST';
  end if;
  insert into public.waitlist(email) values(clean_email) on conflict(email) do nothing;
end;
$$;
revoke all on function public.join_agency_waitlist(text, boolean) from public;
grant execute on function public.join_agency_waitlist(text, boolean) to anon, authenticated;

create table if not exists public.handoff_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  agency_name text not null,
  workflow_count integer not null check (workflow_count between 1 and 3),
  business_purpose text not null,
  amount_cents integer not null default 14900 check(amount_cents = 14900),
  currency text not null default 'USD' check(currency = 'USD'),
  payment_status text not null default 'pending' check(payment_status in ('pending','confirmed','refunded','canceled')),
  payment_reference text,
  payment_confirmed_at timestamptz,
  consent_at timestamptz not null default now(),
  privacy_version text not null default '2026-12-17',
  created_at timestamptz not null default now(),
  constraint workflowproof_payment_confirmation check(payment_status <> 'confirmed' or (payment_reference is not null and payment_confirmed_at is not null))
);
create index if not exists handoff_requests_email_date on public.handoff_requests(email,created_at);
alter table public.handoff_requests enable row level security;
revoke all on public.handoff_requests from public, anon, authenticated;

create or replace function public.request_handoff_sprint(p_email text, p_agency text, p_workflow_count integer, p_purpose text, p_consent boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare clean_email text := lower(btrim(p_email)); new_id uuid;
begin
  if p_consent is distinct from true or clean_email is null or length(clean_email) > 254
    or clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_agency is null or length(btrim(p_agency)) not between 1 and 120
    or p_purpose is null or length(btrim(p_purpose)) not between 10 and 600
    or p_workflow_count is null or p_workflow_count not between 1 and 3 then
    raise exception 'INVALID_HANDOFF_REQUEST';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(clean_email,0));
  if (select count(*) from public.handoff_requests where email=clean_email and created_at > now()-interval '1 day') >= 5 then
    raise exception 'REQUEST_LIMIT';
  end if;
  insert into public.handoff_requests(email,agency_name,workflow_count,business_purpose)
  values(clean_email,btrim(p_agency),p_workflow_count,btrim(p_purpose)) returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.request_handoff_sprint(text,text,integer,text,boolean) from public;
grant execute on function public.request_handoff_sprint(text,text,integer,text,boolean) to anon, authenticated;

-- Server-side cloud-save enforcement. Paid fields are writable by service role only.
create or replace function public.save_scan_report(p_workflow_name text,p_file_name text,p_score integer,p_report jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare remaining integer; saved_report_id uuid; paid boolean;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_workflow_name is null or length(p_workflow_name)>300 or p_file_name is null or length(p_file_name)>300
    or p_score is null or p_score not between 0 and 100 or p_report is null
    or jsonb_typeof(p_report) <> 'object' or octet_length(p_report::text)>2097152 then
    raise exception 'INVALID_REPORT';
  end if;
  select free_scans_remaining,
    plan in ('agency_pro','team_ci') and subscription_status='active' and subscription_expires_at > now()
    into remaining,paid from public.profiles where id=auth.uid() for update;
  if remaining is null then raise exception 'PROFILE_REQUIRED'; end if;
  if not coalesce(paid,false) then
    if remaining <= 0 then raise exception 'NO_FREE_SCANS'; end if;
    update public.profiles set free_scans_remaining=free_scans_remaining-1 where id=auth.uid() returning free_scans_remaining into remaining;
  end if;
  insert into public.scan_reports(user_id,workflow_name,file_name,score,report)
    values(auth.uid(),p_workflow_name,p_file_name,p_score,p_report) returning id into saved_report_id;
  return jsonb_build_object('remaining',remaining,'report_id',saved_report_id,'paid',coalesce(paid,false));
end;
$$;
revoke all on function public.save_scan_report(text,text,integer,jsonb) from public;
grant execute on function public.save_scan_report(text,text,integer,jsonb) to authenticated;

grant select,insert,update,delete on public.waitlist,public.handoff_requests,public.profiles,public.scan_reports to service_role;
commit;
