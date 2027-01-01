create table public.sessions_ev(
 id int generated always as identity primary key, user_id uuid not null references auth.users,
 connector_id uuid not null references public.connectors,started timestamptz not null default now(),ended timestamptz,
 meter_start int not null check(meter_start>=0),meter_stop int check(meter_stop>=meter_start),
 rate int not null check(rate>=0),amount int generated always as (ceil((meter_stop::numeric-meter_start)*rate/1000)::int) stored,
 fee_percent int not null default 0 check(fee_percent between 0 and 100),
 paid boolean default false,refunded boolean default false,payment text unique,invoice text
);
create unique index live_plug on public.sessions_ev(connector_id) where ended is null;
alter table public.sessions_ev enable row level security;
create policy own_history on public.sessions_ev for select using(auth.uid()=user_id or public.is_admin(auth.uid()));
grant select on public.sessions_ev to authenticated;
create table public.memberships(user_id uuid primary key references auth.users,subscription text unique,active boolean default false);
alter table public.memberships enable row level security;
create policy membership on public.memberships for select using(auth.uid()=user_id);
grant select on public.memberships to authenticated;
create function public.performance() returns table(site text,visits bigint,kwh numeric,revenue numeric,commission numeric,faults bigint) language sql security definer stable set search_path='' as $$
 select s.name,count(x.ended),sum((x.meter_stop-x.meter_start)/1000.0),
 sum(x.amount/100.0) filter(where x.paid and not x.refunded),
 sum(x.amount*x.fee_percent/10000.0) filter(where x.paid and not x.refunded),
 (select count(*) from public.connector_status_events h join public.connectors p on p.id=h.connector_id join public.evses u on u.id=p.evse_id where u.station_id=s.id and h.status='faulted' and h.observed_at>now()-interval '7 days')
 from public.stations s join public.operator_organizations o on s.organization_id=o.id
 left join public.evses e on s.id=e.station_id left join public.connectors c on c.evse_id=e.id left join public.sessions_ev x on x.connector_id=c.id
 where (o.owner_user_id=auth.uid() and o.is_verified) or public.is_admin(auth.uid()) group by s.id
$$;
create function public.record_status() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.last_status_at is null or new.last_status_at is not distinct from old.last_status_at then return null;end if;
 insert into public.connector_status_events(connector_id,status,source,observed_at) select new.id,new.status,coalesce(source_system,'manual'),new.last_status_at from public.evses where id=new.evse_id;
 update public.evses set last_seen_at=new.last_status_at,status=(case when exists(select from public.connectors where evse_id=new.evse_id and status='available' and last_status_at>now()-interval '15 minutes') then 'available' when new.status::text in ('charging','faulted','unavailable','occupied') then new.status::text else 'unknown' end)::public.evse_status where id=new.evse_id;
 return null;
end $$;
create trigger history after update on public.connectors for each row execute function public.record_status();
create policy admin_units on public.evses for all to authenticated using(public.is_admin(auth.uid()));
create policy admin_ports on public.connectors for all to authenticated using(public.is_admin(auth.uid()));
create policy admin_device on public.charger_devices for all to authenticated using(public.is_admin(auth.uid()));
create policy admin_stations on public.stations for all to authenticated using(public.is_admin(auth.uid()));
create policy admin_org_management on public.operator_organizations for all to authenticated using(public.is_admin(auth.uid()));
