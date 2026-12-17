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
