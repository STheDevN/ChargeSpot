alter table public.notifications add column delivered_at timestamptz;
create function public.busy_until(port uuid) returns timestamptz language sql security definer stable set search_path='' as $$
 select max(ends) from public.reservations r join public.connectors c on c.id=r.connector_id join public.evses e on e.id=c.evse_id join public.stations s on s.id=e.station_id
 where r.connector_id=port and not r.cancelled and r.starts<=now() and r.ends>now() and s.is_active and s.is_published and s.access_type='public'
$$;
create policy no_draft_review_host on public.host_applications as restrictive for select using(status<>'draft' or user_id=auth.uid());
create policy no_draft_review_enterprise on public.enterprise_onboarding_requests as restrictive for select using(status<>'draft' or user_id=auth.uid());
create index station_geo on public.stations(lat,lng) where is_active and is_published;
create index recent_status on public.connector_status_events(connector_id,observed_at desc);

-- Provision new, unverified organizations only after an administrator approves.
create function public.provision_partner() returns trigger language plpgsql security definer set search_path='' as $$
declare kind public.organization_type; partner_role public.app_role;
begin
 if new.status::text='approved' and old.status::text<>'approved' and public.is_admin(auth.uid()) then
   if tg_table_name='host_applications' then kind='individual_host';partner_role='host';
   else kind='cpo';partner_role='operator';end if;
   if new.organization_id is null then
     insert into public.operator_organizations(owner_user_id,name,org_type,contact_name,contact_phone,contact_email)
     values(new.user_id,coalesce(nullif(to_jsonb(new)->>'site_name',''),to_jsonb(new)->>'organization_name',new.contact_name,'Partner'),kind,new.contact_name,new.contact_phone,new.contact_email)
     returning id into new.organization_id;
   end if;
   insert into public.user_roles(user_id,role) values(new.user_id,partner_role) on conflict do nothing;
 end if;
 return new;
end $$;
create trigger provision_host before update on public.host_applications for each row execute function public.provision_partner();
create trigger provision_network before update on public.enterprise_onboarding_requests for each row execute function public.provision_partner();

-- Only reveal a coarse estimate after five completed sessions on this connector.
create function public.wait_minutes(port uuid) returns integer language sql security definer stable set search_path='' as $$
 with past as (
   select extract(epoch from (ended-started))/60 as duration from public.sessions_ev
   where connector_id=port and ended>started and started>now()-interval '90 days' order by started desc limit 50
 ), current_use as (
   select extract(epoch from (now()-x.started))/60 as elapsed from public.sessions_ev x
   join public.connectors c on x.connector_id=c.id join public.evses e on e.id=c.evse_id join public.stations s on s.id=e.station_id
   where x.connector_id=port and x.ended is null and c.status='charging' and c.last_status_at>now()-interval '15 minutes'
    and s.is_active and s.is_published and s.access_type='public'
 )
 select case when count(*)>=5 then ceil(avg(duration-elapsed)/5)::int*5 end
 from past cross join current_use where duration>elapsed
$$;
create index recent_sessions on public.sessions_ev(connector_id,started desc);
alter table public.sessions_ev add constraint session_end_meter check((ended is null)=(meter_stop is null) and (ended is null or ended>=started));
