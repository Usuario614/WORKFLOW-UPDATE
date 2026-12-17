-- WorkflowProof SaaS foundation (backward-compatible migration).
-- Run this entire script in Supabase Dashboard -> SQL Editor.
-- No workflow JSON is uploaded. Only audit reports, optional branding, and waitlist leads are stored.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  free_scans_remaining integer not null default 2 check (free_scans_remaining between 0 and 2),
  plan text not null default 'free' check (plan in ('free', 'agency_pro', 'team_ci')),
  subscription_status text not null default 'inactive' check (subscription_status in ('inactive', 'trialing', 'active', 'past_due', 'canceled')),
  billing_provider text,
  billing_customer_id text,
  billing_subscription_id text,
  current_period_end timestamptz,
  agency_name text,
  agency_logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe idempotent upgrades for existing deployments created with v0.13.x.
alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists subscription_status text not null default 'inactive';
alter table public.profiles add column if not exists billing_provider text;
alter table public.profiles add column if not exists billing_customer_id text;
alter table public.profiles add column if not exists billing_subscription_id text;
alter table public.profiles add column if not exists current_period_end timestamptz;
alter table public.profiles add column if not exists agency_name text;
alter table public.profiles add column if not exists agency_logo_url text;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_plan_check') then
    alter table public.profiles
      add constraint profiles_plan_check check (plan in ('free', 'agency_pro', 'team_ci'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_subscription_status_check') then
    alter table public.profiles
      add constraint profiles_subscription_status_check check (subscription_status in ('inactive', 'trialing', 'active', 'past_due', 'canceled'));
  end if;
end $$;

create index if not exists profiles_billing_customer_idx
  on public.profiles (billing_customer_id)
  where billing_customer_id is not null;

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

-- Lead capture for Agency Pro / Team & CI waitlist and Handoff Sprint inquiries.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(trim(email)) >= 5 and position('@' in email) > 1),
  plan_interest text not null default 'agency_pro' check (plan_interest in ('agency_pro', 'team_ci', 'handoff_sprint')),
  company_name text,
  monthly_deliveries text,
  source text not null default 'landing',
  created_at timestamptz not null default now()
);

create unique index if not exists waitlist_email_plan_unique_idx
  on public.waitlist (lower(trim(email)), plan_interest);

alter table public.profiles enable row level security;
alter table public.scan_reports enable row level security;
alter table public.waitlist enable row level security;

-- Profiles RLS
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own branding" on public.profiles;
create policy "Users can update own branding"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Prevent authenticated clients from modifying billing, plan, or credit columns directly.
-- Only service_role (e.g. Stripe/Lemon Squeezy webhook Edge Function) or SECURITY DEFINER RPCs may alter them.
create or replace function public.protect_profile_billing_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.free_scans_remaining is distinct from old.free_scans_remaining
      or new.plan is distinct from old.plan
      or new.subscription_status is distinct from old.subscription_status
      or new.billing_provider is distinct from old.billing_provider
      or new.billing_customer_id is distinct from old.billing_customer_id
      or new.billing_subscription_id is distinct from old.billing_subscription_id
      or new.current_period_end is distinct from old.current_period_end
      or new.created_at is distinct from old.created_at then
      raise exception 'BILLING_FIELDS_READ_ONLY';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.protect_profile_billing_fields() from public;

drop trigger if exists trg_protect_profile_billing_fields on public.profiles;
create trigger trg_protect_profile_billing_fields
  before update on public.profiles
  for each row execute procedure public.protect_profile_billing_fields();

-- Scan reports RLS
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

-- Waitlist RLS: insert-only from public clients (no reading or scraping emails).
drop policy if exists "Anyone can join waitlist" on public.waitlist;
create policy "Anyone can join waitlist"
  on public.waitlist for insert
  to anon, authenticated
  with check (true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, free_scans_remaining, plan, subscription_status)
  values (new.id, 2, 'free', 'inactive')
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
insert into public.profiles (id, free_scans_remaining, plan, subscription_status)
select id, 2, 'free', 'inactive' from auth.users
on conflict (id) do nothing;

-- Atomic save operation:
--   - Active paid plans (agency_pro / team_ci): unlimited cloud saves without decrementing credits.
--   - Free plan: decrements free_scans_remaining inside the same transaction.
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
  v_plan text;
  v_status text;
  remaining integer;
  saved_report_id uuid;
  is_unlimited boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select plan, subscription_status, free_scans_remaining
    into v_plan, v_status, remaining
    from public.profiles
   where id = auth.uid()
   for update;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  if v_plan in ('agency_pro', 'team_ci') and v_status in ('active', 'trialing') then
    is_unlimited := true;
  else
    if remaining is null or remaining <= 0 then
      raise exception 'NO_FREE_SCANS';
    end if;

    update public.profiles
       set free_scans_remaining = free_scans_remaining - 1,
           updated_at = now()
     where id = auth.uid()
       and free_scans_remaining > 0
    returning free_scans_remaining into remaining;

    if remaining is null then
      raise exception 'NO_FREE_SCANS';
    end if;
  end if;

  insert into public.scan_reports (user_id, workflow_name, file_name, score, report)
  values (auth.uid(), p_workflow_name, p_file_name, p_score, p_report)
  returning id into saved_report_id;

  return jsonb_build_object(
    'remaining', remaining,
    'unlimited', is_unlimited,
    'plan', v_plan,
    'report_id', saved_report_id
  );
end;
$$;

revoke all on function public.save_scan_report(text, text, integer, jsonb) from public;
grant execute on function public.save_scan_report(text, text, integer, jsonb) to authenticated;

grant select on public.profiles to authenticated;
grant update (agency_name, agency_logo_url) on public.profiles to authenticated;
grant select, delete on public.scan_reports to authenticated;
grant insert (email, plan_interest, company_name, monthly_deliveries, source) on public.waitlist to anon, authenticated;
