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
