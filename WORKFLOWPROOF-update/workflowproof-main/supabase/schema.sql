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



-- v0.14.2: normalized billing metadata, bounded branding RPC and expiry checks.
begin;
alter table public.profiles
  add column if not exists billing_provider text,
  add column if not exists billing_subscription_id text,
  add column if not exists current_period_end timestamptz,
  add column if not exists updated_at timestamptz not null default now();
alter table public.profiles drop constraint if exists profiles_subscription_status_check;
update public.profiles set subscription_expires_at=coalesce(subscription_expires_at,current_period_end),
  current_period_end=coalesce(current_period_end,subscription_expires_at)
where subscription_expires_at is null or current_period_end is null;

create or replace function public.get_my_entitlements()
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce((select jsonb_build_object(
    'plan',plan,'subscription_status',subscription_status,
    'subscription_expires_at',subscription_expires_at,'current_period_end',current_period_end,
    'agency_name',agency_name,'agency_logo_url',agency_logo_url
  ) from public.profiles where id=auth.uid()),jsonb_build_object('plan','free','subscription_status','inactive'));
$$;
revoke all on function public.get_my_entitlements() from public,anon;
grant execute on function public.get_my_entitlements() to authenticated;

create or replace function public.update_agency_branding(p_agency_name text,p_agency_logo_url text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if coalesce(length(p_agency_name),0)>120 or coalesce(length(p_agency_logo_url),0)>2048
    or (coalesce(p_agency_logo_url,'')<>'' and p_agency_logo_url !~ '^https://[^[:space:]]+$') then raise exception 'INVALID_BRANDING'; end if;
  update public.profiles set agency_name=nullif(btrim(p_agency_name),''),agency_logo_url=nullif(btrim(p_agency_logo_url),''),updated_at=now() where id=auth.uid();
end;
$$;
revoke all on function public.update_agency_branding(text,text) from public,anon;
grant execute on function public.update_agency_branding(text,text) to authenticated;

-- Only a trusted server/operator can call this. No provider webhook is implied.
create or replace function public.set_billing_subscription(p_user_id uuid,p_provider text,p_customer_id text,p_subscription_id text,p_plan text,p_status text,p_period_end timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
  if p_plan is null or p_plan not in ('free','agency_pro','team_ci') or p_status is null
     or p_status not in ('inactive','trialing','active','past_due','canceled','unpaid','paused','incomplete','incomplete_expired')
     or (p_status='active' and p_plan<>'free' and (p_period_end is null or p_period_end<=now())) then raise exception 'INVALID_SUBSCRIPTION'; end if;
  update public.profiles set plan=p_plan,subscription_status=p_status,subscription_expires_at=p_period_end,
    current_period_end=p_period_end,billing_provider=p_provider,billing_customer_id=p_customer_id,
    billing_subscription_id=p_subscription_id,updated_at=now() where id=p_user_id;
  if not found then raise exception 'PROFILE_REQUIRED'; end if;
end;
$$;
revoke all on function public.set_billing_subscription(uuid,text,text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.set_billing_subscription(uuid,text,text,text,text,text,timestamptz) to service_role;

create or replace function public.save_scan_report(p_workflow_name text,p_file_name text,p_score integer,p_report jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare remaining integer; saved_report_id uuid; paid boolean;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_workflow_name is null or length(p_workflow_name)>300 or p_file_name is null or length(p_file_name)>300
     or p_score is null or p_score not between 0 and 100 or p_report is null
     or jsonb_typeof(p_report)<>'object' or octet_length(p_report::text)>2097152 then raise exception 'INVALID_REPORT'; end if;
  select free_scans_remaining,
    plan in ('agency_pro','team_ci') and subscription_status='active'
      and least(subscription_expires_at,current_period_end)>now()
    into remaining,paid from public.profiles where id=auth.uid() for update;
  if remaining is null then raise exception 'PROFILE_REQUIRED'; end if;
  if not coalesce(paid,false) then
    if remaining<=0 then raise exception 'NO_FREE_SCANS'; end if;
    update public.profiles set free_scans_remaining=free_scans_remaining-1,updated_at=now() where id=auth.uid() returning free_scans_remaining into remaining;
  end if;
  insert into public.scan_reports(user_id,workflow_name,file_name,score,report)
    values(auth.uid(),p_workflow_name,p_file_name,p_score,p_report) returning id into saved_report_id;
  return jsonb_build_object('remaining',remaining,'report_id',saved_report_id,'paid',coalesce(paid,false));
end;
$$;
revoke all on function public.save_scan_report(text,text,integer,jsonb) from public,anon;
grant execute on function public.save_scan_report(text,text,integer,jsonb) to authenticated;
commit;

-- First-party aggregate counters. Counts are untrusted signals, not unique users or revenue.
create table if not exists public.funnel_daily_counts(day date not null, event text not null, total bigint not null default 0 check(total>=0), primary key(day,event));
alter table public.funnel_daily_counts enable row level security;
revoke all on public.funnel_daily_counts from public,anon,authenticated;
grant select on public.funnel_daily_counts to service_role;
create or replace function public.record_funnel_event(p_event text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_event is null or p_event not in ('demo_loaded','workflow_scanned','sample_report_opened','release_pack_downloaded','handoff_cta_clicked','waitlist_submitted','pricing_cta_clicked') then raise exception 'INVALID_EVENT'; end if;
 insert into public.funnel_daily_counts(day,event,total) values((now() at time zone 'UTC')::date,p_event,1)
 on conflict(day,event) do update set total=least(funnel_daily_counts.total+1,1000000000);
end; $$;
revoke all on function public.record_funnel_event(text) from public;
grant execute on function public.record_funnel_event(text) to anon,authenticated;

-- Trusted operator events only: this is not a bank or PSP integration.
create table if not exists public.manual_billing_events(event_id text primary key,user_id uuid not null references public.profiles(id),occurred_at timestamptz not null,payload jsonb not null,received_at timestamptz not null default now());
alter table public.manual_billing_events enable row level security;
revoke all on public.manual_billing_events from public,anon,authenticated;
grant select on public.manual_billing_events to service_role;
create or replace function public.apply_manual_billing_event(p_event jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare uid uuid; event_time timestamptz; end_time timestamptz; previous jsonb; last_event timestamptz;
begin
 if p_event is null or jsonb_typeof(p_event)<>'object' or length(p_event::text)>4096
 or coalesce(p_event->>'id','') !~ '^[A-Za-z0-9_-]{8,120}$'
 or coalesce(p_event->>'type','') not in ('purchase','renewal','cancellation')
 or coalesce(p_event->>'plan','') not in ('agency_pro','team_ci')
 or coalesce(p_event->>'settlementReference','')='' or length(p_event->>'settlementReference')>160 then raise exception 'INVALID_BILLING_EVENT'; end if;
 uid=(p_event->>'userId')::uuid; event_time=(p_event->>'occurredAt')::timestamptz;
 if event_time is null or event_time>now()+interval '5 minutes' then raise exception 'INVALID_EVENT_TIME'; end if;
 perform 1 from public.profiles where id=uid for update;
 if not found then raise exception 'PROFILE_REQUIRED'; end if;
 select payload into previous from public.manual_billing_events where event_id=p_event->>'id';
 if found then if previous<>p_event then raise exception 'EVENT_ID_CONFLICT'; end if; return 'duplicate'; end if;
 select max(occurred_at) into last_event from public.manual_billing_events where user_id=uid;
 if last_event is not null and event_time<=last_event then raise exception 'STALE_BILLING_EVENT'; end if;
 end_time=(p_event->>'periodEnd')::timestamptz;
 if p_event->>'type'<>'cancellation' and (end_time is null or end_time<=now() or end_time>now()+interval '366 days') then raise exception 'INVALID_PERIOD'; end if;
 perform public.set_billing_subscription(uid,'manual',uid::text,'manual-'||uid::text,p_event->>'plan',case when p_event->>'type'='cancellation' then 'canceled' else 'active' end,end_time);
 insert into public.manual_billing_events(event_id,user_id,occurred_at,payload) values(p_event->>'id',uid,event_time,p_event);
 return 'applied';
end; $$;
revoke all on function public.apply_manual_billing_event(jsonb) from public,anon,authenticated;
grant execute on function public.apply_manual_billing_event(jsonb) to service_role;
