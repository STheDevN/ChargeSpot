alter table public.stations add column if not exists district text, add column if not exists taluka text, add column opening_hours text,
 add constraint station_coordinates check(lat between -90 and 90 and lng between -180 and 180) not valid;
alter table public.host_applications add column if not exists district text, add column if not exists taluka text,
 add column latitude float8 check(latitude between -90 and 90), add column longitude float8 check(longitude between -180 and 180), add column document_path text;
alter table public.enterprise_onboarding_requests add column review_notes text;
update storage.buckets set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf','image/jpeg','image/png'] where id='application_documents';
drop policy "Users can create own application documents" on public.application_documents;
drop policy "Users can delete own application documents" on public.application_documents;
drop policy "Users can delete own application documents in storage" on storage.objects;
create policy "Remove unattached files" on storage.objects for delete to authenticated using
(bucket_id='application_documents' and (storage.foldername(name))[1]=auth.uid()::text and not exists(select from public.application_documents d where d.file_path=name));

create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users on delete cascade,message text not null,created_at timestamptz default now());
alter table public.notifications enable row level security;
create policy inbox on public.notifications for select using(user_id=auth.uid());
create table public.audit_log(id bigint generated always as identity primary key,actor uuid,entity text,record_id uuid,operation text,details jsonb,created_at timestamptz default now());
alter table public.audit_log enable row level security;
create policy audit_read on public.audit_log for select using(public.is_admin(auth.uid()));
create function public.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_log(actor,entity,record_id,operation,details) values(auth.uid(),tg_table_name,coalesce(new.id,old.id),tg_op,jsonb_build_object('before',to_jsonb(old)->'status','after',to_jsonb(new)->'status','reason',to_jsonb(new)->'review_notes'));
 return null;
end $$;
create function public.check_application() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin(auth.uid()) then
  if new.user_id is distinct from auth.uid() or new.status::text not in ('draft','submitted') or
   (tg_op='UPDATE' and old.status::text not in ('draft','submitted')) or new.reviewed_by is not null or new.reviewed_at is not null or new.review_notes is not null or
   (new.organization_id is not null and not public.user_owns_organization(new.organization_id,auth.uid())) then raise exception 'Application cannot be changed'; end if;
 elsif tg_op='UPDATE' and new.status is distinct from old.status then
  new.reviewed_at=now();new.reviewed_by=auth.uid();
  insert into public.notifications(user_id,message) values(new.user_id,'Application '||new.id||' — '||new.status::text||coalesce(' · '||new.review_notes,''));
 end if;
 if tg_table_name='host_applications' then
  if not public.is_admin(auth.uid()) then new.next_step=null;end if;
  new.feasibility_score=10+case when new.parking_slots>=2 then 25 else 0 end+case when new.land_area_sqft>=500 then 20 else 0 end+case when new.sanctioned_load_kw>=20 then 30 else 0 end+case when new.expected_daily_traffic>=100 then 15 else 0 end;
  if new.document_path is not null and (split_part(new.document_path,'/',1)<>new.user_id::text or not exists(select from storage.objects where bucket_id='application_documents' and name=new.document_path)) then raise exception 'Invalid document'; end if;
 end if;
 return new;
end $$;
create trigger host_guard before insert or update on public.host_applications for each row execute function public.check_application();
create trigger enterprise_guard before insert or update on public.enterprise_onboarding_requests for each row execute function public.check_application();
create function public.link_document() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.document_path is not null and new.document_path is distinct from old.document_path then
 insert into public.application_documents(user_id,host_application_id,document_type,file_path) values(new.user_id,new.id,'other',new.document_path);
 end if; return null;
end $$;
create trigger attach after insert or update on public.host_applications for each row execute function public.link_document();
drop policy "Users can add host role to themselves" on public.user_roles;
drop policy "Users can add operator role to themselves" on public.user_roles;
create policy manage_roles on public.user_roles for all to authenticated using(public.is_admin(auth.uid()) and role in ('host','operator')) with check(public.is_admin(auth.uid()) and role in ('host','operator'));
create policy admin_org on public.operator_organizations for insert to authenticated with check(public.is_admin(auth.uid()));
create policy verified_insert on public.operator_organizations as restrictive for insert to authenticated with check(not is_verified or public.is_admin(auth.uid()));
create policy verified_update on public.operator_organizations as restrictive for update to authenticated using(not is_verified or public.is_admin(auth.uid())) with check(not is_verified or public.is_admin(auth.uid()));
do $$declare t text;op text;
begin
 foreach t in array array['stations','evses','connectors','connector_status_events','charger_devices'] loop
 foreach op in array array['insert','update','delete'] loop
 execute format('create policy admin_only_%s on public.%I as restrictive for %s to authenticated %s',op,t,op,case when op='insert' then 'with check(public.is_admin(auth.uid()))' else 'using(public.is_admin(auth.uid()))' end);
 end loop;
 end loop;
 foreach t in array array['host_applications','enterprise_onboarding_requests','operator_organizations','stations','station_reviews','station_reports','user_roles','evses','connectors'] loop
 execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_change()',t);
 end loop;
end $$;
create policy open_reports on public.station_reports as restrictive for insert to authenticated with check(status='open');
create table public.inquiries(id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 150),email text not null check(email like '%_@_%._%'),subject text not null check(length(trim(subject)) between 1 and 200),message text not null check(length(trim(message)) between 1 and 5000),created_at timestamptz default now());
alter table public.inquiries enable row level security;
create policy send_message on public.inquiries for insert with check(true);
create policy read_messages on public.inquiries for select using(public.is_admin(auth.uid()));
create table public.settings(id int primary key check(id=1),platform text not null,support text not null);
alter table public.settings enable row level security;
create policy read_settings on public.settings for select using(true);
create policy write_settings on public.settings for all using(public.is_admin(auth.uid()));
create table public.favorites(user_id uuid references auth.users on delete cascade,station_id text, label text,primary key(user_id,station_id));
alter table public.favorites enable row level security;
create policy own_favorites on public.favorites for all using(auth.uid()=user_id);
create table public.reservations(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users,connector_id uuid not null references public.connectors,starts timestamptz not null,ends timestamptz not null,cancelled boolean not null default false,check(ends>starts and ends<=starts+interval '4 hours'));
alter table public.reservations enable row level security;
create policy own_slots on public.reservations for select using(user_id=auth.uid() or public.is_admin(auth.uid()));
create index slot_index on public.reservations(connector_id,starts) where not cancelled;
create function public.reserve(port uuid,at_time timestamptz,minutes int) returns uuid language plpgsql security definer set search_path='' as $$
declare finish timestamptz=at_time+make_interval(mins=>minutes);result uuid;
begin
 if auth.uid() is null or at_time<now() or at_time>now()+interval '30 days' or minutes not between 15 and 240 then raise exception 'Invalid reservation';end if;
 perform 1 from public.connectors c join public.evses e on c.evse_id=e.id join public.stations s on s.id=e.station_id where c.id=port and s.is_active and s.is_published and s.access_type='public' and c.status not in ('faulted','unavailable') for update of c;
 if not found or exists(select from public.reservations where connector_id=port and not cancelled and starts<finish and ends>at_time) then raise exception 'Slot unavailable';end if;
 insert into public.reservations(user_id,connector_id,starts,ends) values(auth.uid(),port,at_time,finish) returning id into result;return result;
end $$;
create function public.cancel_slot(slot uuid) returns void language plpgsql security definer set search_path='' as $$
begin update public.reservations set cancelled=true where id=slot and user_id=auth.uid() and starts>now() and not cancelled;
 if not found then raise exception 'Cannot cancel';end if;end $$;
grant select on public.notifications,public.audit_log,public.reservations,public.inquiries to authenticated;
grant insert on public.inquiries to anon,authenticated;
grant select on public.settings to anon,authenticated;
grant insert,update on public.settings to authenticated;
grant select,insert,delete on public.favorites to authenticated;
