-- ==========================================
-- SUPABASE SCHEMA FOR EV CHARGING PLATFORM
-- Revised for:
-- 1) Driver discovery
-- 2) Host onboarding
-- 3) Enterprise charger onboarding
-- 4) Future OCPP / OCPI support
-- Run in Supabase SQL Editor
-- ==========================================

-- ==========================================
-- EXTENSIONS
-- ==========================================
create extension if not exists pgcrypto;

-- ==========================================
-- CLEANUP (Uncommented for fresh setup)
-- ==========================================
drop table if exists public.application_documents cascade;
drop table if exists public.connector_status_events cascade;
drop table if exists public.connectors cascade;
drop table if exists public.evses cascade;
drop table if exists public.stations cascade;
drop table if exists public.charger_devices cascade;
drop table if exists public.enterprise_onboarding_requests cascade;
drop table if exists public.host_applications cascade;
drop table if exists public.station_reports cascade;
drop table if exists public.station_reviews cascade;
drop table if exists public.operator_organizations cascade;
drop table if exists public.user_roles cascade;
drop table if exists public.profiles cascade;

drop type if exists public.app_role cascade;
drop type if exists public.host_application_status cascade;
drop type if exists public.enterprise_onboarding_status cascade;
drop type if exists public.organization_type cascade;
drop type if exists public.station_access_type cascade;
drop type if exists public.station_location_type cascade;
drop type if exists public.station_source_type cascade;
drop type if exists public.evse_status cascade;
drop type if exists public.connector_status cascade;
drop type if exists public.current_type cascade;
drop type if exists public.integration_type cascade;
drop type if exists public.protocol_version cascade;
drop type if exists public.report_issue_type cascade;
drop type if exists public.report_status cascade;
drop type if exists public.document_type cascade;

-- ==========================================
-- ENUMS
-- ==========================================

create type public.app_role as enum (
  'driver',
  'host',
  'operator',
  'admin'
);

create type public.host_application_status as enum (
  'draft',
  'submitted',
  'under_review',
  'site_survey',
  'feasible',
  'approved',
  'rejected',
  'installed',
  'activated'
);

create type public.enterprise_onboarding_status as enum (
  'draft',
  'submitted',
  'technical_review',
  'integration_pending',
  'metadata_validation',
  'approved',
  'live',
  'rejected'
);

create type public.organization_type as enum (
  'individual_host',
  'hotel',
  'petrol_pump',
  'restaurant',
  'mall',
  'parking_operator',
  'commercial_property',
  'fleet',
  'cpo',
  'other'
);

create type public.station_access_type as enum (
  'public',
  'private',
  'restricted'
);

create type public.station_location_type as enum (
  'hotel',
  'petrol_pump',
  'restaurant',
  'mall',
  'parking',
  'commercial_property',
  'fleet_depot',
  'residential',
  'highway_stop',
  'other'
);

create type public.station_source_type as enum (
  'manual',
  'ocpp',
  'ocpi',
  'partner_api'
);

create type public.evse_status as enum (
  'available',
  'occupied',
  'charging',
  'unavailable',
  'faulted',
  'unknown'
);

create type public.connector_status as enum (
  'available',
  'preparing',
  'charging',
  'occupied',
  'suspended_ev',
  'suspended_evse',
  'finishing',
  'reserved',
  'unavailable',
  'faulted',
  'unknown'
);

create type public.current_type as enum (
  'AC',
  'DC'
);

create type public.integration_type as enum (
  'manual',
  'ocpp',
  'ocpi',
  'partner_api'
);

create type public.protocol_version as enum (
  'ocpp_1_6',
  'ocpp_2_0_1',
  'ocpi_2_1_1',
  'ocpi_2_2_1',
  'other'
);

create type public.report_issue_type as enum (
  'offline',
  'damaged',
  'incorrect_location',
  'blocked_access',
  'occupied',
  'pricing_issue',
  'other'
);

create type public.report_status as enum (
  'open',
  'resolved',
  'dismissed'
);

create type public.document_type as enum (
  'identity_proof',
  'ownership_proof',
  'electricity_bill',
  'site_photo',
  'layout_plan',
  'business_document',
  'other'
);

-- ==========================================
-- CORE USER TABLES
-- ==========================================

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  city text,
  state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- ==========================================
-- ORGANIZATIONS
-- For hosts and enterprise operators
-- ==========================================

create table public.operator_organizations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  org_type public.organization_type not null,
  contact_name text,
  contact_email text,
  contact_phone text,
  address text,
  city text,
  
  state text,
  district text,
  taluka text,
  country text not null default 'India',

  website_url text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- HOST APPLICATIONS
-- New site onboarding
-- ==========================================

create table public.host_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid references public.operator_organizations(id) on delete set null,

  site_name text,
  property_type text not null,
  address text not null,
  city text not null,
  
  state text not null,
  district text,
  taluka text,
  pincode text,


  land_area_sqft numeric,
  parking_slots integer,
  expected_daily_traffic integer,

  electricity_connection_type text,
  sanctioned_load_kw numeric(10,2),
  transformer_available boolean,
  power_availability text,

  highway_access boolean default false,
  amenities text[] default '{}',

  contact_name text,
  contact_email text,
  contact_phone text,

  notes text,
  status public.host_application_status not null default 'draft',

  review_notes text,
  feasibility_score integer check (feasibility_score between 1 and 100),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  next_step text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- ENTERPRISE ONBOARDING
-- Existing charger / network onboarding
-- ==========================================

create table public.enterprise_onboarding_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid references public.operator_organizations(id) on delete set null,

  organization_name text not null,
  business_type text not null,
  contact_name text not null,
  contact_email text,
  contact_phone text,

  charger_count integer,
  site_count integer,

  integration_type public.integration_type not null default 'manual',
  protocol_version public.protocol_version,
  backend_provider text,
  notes text,

  status public.enterprise_onboarding_status not null default 'draft',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- STATIONS / EVSES / CONNECTORS
-- Hierarchy aligned with EV charging platforms
-- ==========================================

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.operator_organizations(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,

  name text not null,
  address text not null,
  city text not null,
  state text,
  country text not null default 'India',
  pincode text,

  lat double precision not null,
  lng double precision not null,

  access_type public.station_access_type not null default 'public',
  location_type public.station_location_type not null default 'other',
  source_type public.station_source_type not null default 'manual',

  amenities text[] default '{}',
  instructions text,

  is_published boolean not null default false,
  is_active boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.evses (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,

  external_evse_id text,
  display_name text,
  floor_level text,
  parking_bay_label text,

  status public.evse_status not null default 'unknown',
  source_system public.integration_type default 'manual',
  ocpp_charge_point_id text,
  last_seen_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (station_id, external_evse_id)
);

create table public.connectors (
  id uuid primary key default gen_random_uuid(),
  evse_id uuid not null references public.evses(id) on delete cascade,

  connector_no integer,
  connector_type text not null,
  power_kw numeric(10,2),
  current_type public.current_type,

  status public.connector_status not null default 'unknown',
  pricing_display text,
  last_status_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (evse_id, connector_no)
);

-- ==========================================
-- CHARGER DEVICES
-- For OCPP / hardware mapping later
-- ==========================================

create table public.charger_devices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.operator_organizations(id) on delete cascade,
  station_id uuid references public.stations(id) on delete set null,

  charge_point_id text not null unique,
  vendor_name text,
  model text,
  firmware_version text,
  protocol_version public.protocol_version,
  integration_type public.integration_type not null default 'ocpp',

  connectivity_status text not null default 'offline' check (connectivity_status in ('online', 'offline', 'unknown')),
  last_heartbeat_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- CONNECTOR STATUS HISTORY
-- For live status / audit trail
-- ==========================================

create table public.connector_status_events (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references public.connectors(id) on delete cascade,
  status public.connector_status not null,
  error_code text,
  vendor_error_code text,
  source public.integration_type not null default 'manual',
  raw_payload jsonb,
  observed_at timestamptz not null default now()
);

-- ==========================================
-- REVIEWS & REPORTS
-- Discovery-quality feedback
-- ==========================================

create table public.station_reviews (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  review_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (station_id, user_id)
);

create table public.station_reports (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  issue_type public.report_issue_type not null,
  description text,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- DOCUMENT METADATA
-- Maps storage files to applications
-- ==========================================

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  host_application_id uuid references public.host_applications(id) on delete cascade,
  enterprise_request_id uuid references public.enterprise_onboarding_requests(id) on delete cascade,
  document_type public.document_type not null,
  file_path text not null,
  created_at timestamptz not null default now(),
  check (
    host_application_id is not null
    or enterprise_request_id is not null
  )
);

-- ==========================================
-- INDEXES
-- ==========================================

create index idx_profiles_user_id on public.profiles(user_id);
create index idx_user_roles_user_id on public.user_roles(user_id);

create index idx_operator_organizations_owner on public.operator_organizations(owner_user_id);

create index idx_host_applications_user_id on public.host_applications(user_id);
create index idx_host_applications_status on public.host_applications(status);

create index idx_enterprise_requests_user_id on public.enterprise_onboarding_requests(user_id);
create index idx_enterprise_requests_status on public.enterprise_onboarding_requests(status);

create index idx_stations_org_id on public.stations(organization_id);
create index idx_stations_created_by on public.stations(created_by);
create index idx_stations_city on public.stations(city);
create index idx_stations_active_published on public.stations(is_active, is_published);

create index idx_evses_station_id on public.evses(station_id);
create index idx_connectors_evse_id on public.connectors(evse_id);
create index idx_connector_status_events_connector_id on public.connector_status_events(connector_id);
create index idx_connector_status_events_observed_at on public.connector_status_events(observed_at desc);

create index idx_station_reviews_station_id on public.station_reviews(station_id);
create index idx_station_reports_station_id on public.station_reports(station_id);

create index idx_application_documents_user_id on public.application_documents(user_id);
create index idx_application_documents_host_app_id on public.application_documents(host_application_id);

create index idx_application_documents_enterprise_req_id on public.application_documents(enterprise_request_id);

create index idx_stations_state on public.stations(state);
create index idx_stations_district on public.stations(district);
create index idx_stations_taluka on public.stations(taluka);
create index idx_host_applications_district on public.host_applications(district);
create index idx_host_applications_taluka on public.host_applications(taluka);


-- Optional geo-friendly composite index for basic filtering
create index idx_stations_city_location on public.stations(city, lat, lng);

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  );
$$;

create or replace function public.is_admin(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role(_user_id, 'admin'::public.app_role);
$$;

create or replace function public.user_owns_organization(_org_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.operator_organizations oo
    where oo.id = _org_id
      and oo.owner_user_id = _user_id
  );
$$;

create or replace function public.user_owns_station(_station_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.stations s
    join public.operator_organizations oo on oo.id = s.organization_id
    where s.id = _station_id
      and oo.owner_user_id = _user_id
  );
$$;

create or replace function public.user_owns_evse(_evse_id uuid, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.evses e
    join public.stations s on s.id = e.station_id
    join public.operator_organizations oo on oo.id = s.organization_id
    where e.id = _evse_id
      and oo.owner_user_id = _user_id
  );
$$;

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ==========================================
-- AUTO PROFILE + DEFAULT ROLE ON SIGNUP
-- ==========================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');

  insert into public.user_roles (user_id, role)
  values (new.id, 'driver');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ==========================================
-- UPDATED_AT TRIGGERS
-- ==========================================

create trigger update_profiles_updated_at
before update on public.profiles
for each row execute function public.update_updated_at_column();

create trigger update_operator_organizations_updated_at
before update on public.operator_organizations
for each row execute function public.update_updated_at_column();

create trigger update_host_applications_updated_at
before update on public.host_applications
for each row execute function public.update_updated_at_column();

create trigger update_enterprise_onboarding_requests_updated_at
before update on public.enterprise_onboarding_requests
for each row execute function public.update_updated_at_column();

create trigger update_stations_updated_at
before update on public.stations
for each row execute function public.update_updated_at_column();

create trigger update_evses_updated_at
before update on public.evses
for each row execute function public.update_updated_at_column();

create trigger update_connectors_updated_at
before update on public.connectors
for each row execute function public.update_updated_at_column();

create trigger update_charger_devices_updated_at
before update on public.charger_devices
for each row execute function public.update_updated_at_column();

create trigger update_station_reviews_updated_at
before update on public.station_reviews
for each row execute function public.update_updated_at_column();

create trigger update_station_reports_updated_at
before update on public.station_reports
for each row execute function public.update_updated_at_column();

-- ==========================================
-- ENABLE RLS
-- ==========================================

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.operator_organizations enable row level security;
alter table public.host_applications enable row level security;
alter table public.enterprise_onboarding_requests enable row level security;
alter table public.stations enable row level security;
alter table public.evses enable row level security;
alter table public.connectors enable row level security;
alter table public.charger_devices enable row level security;
alter table public.connector_status_events enable row level security;
alter table public.station_reviews enable row level security;
alter table public.station_reports enable row level security;
alter table public.application_documents enable row level security;

-- ==========================================
-- RLS POLICIES
-- ==========================================

-- PROFILES
create policy "Users can view own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own profile"
on public.profiles
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Admins can view all profiles"
on public.profiles
for select
to authenticated
using (public.is_admin(auth.uid()));

-- USER ROLES
create policy "Users can view own roles"
on public.user_roles
for select
to authenticated
using (auth.uid() = user_id);

create policy "Admins can view all roles"
on public.user_roles
for select
to authenticated
using (public.is_admin(auth.uid()));

create policy "Users can add host role to themselves"
on public.user_roles
for insert
to authenticated
with check (
  auth.uid() = user_id
  and role = 'host'
);

create policy "Users can add operator role to themselves"
on public.user_roles
for insert
to authenticated
with check (
  auth.uid() = user_id
  and role = 'operator'
);

-- ORGANIZATIONS
create policy "Users can view own organizations"
on public.operator_organizations
for select
to authenticated
using (
  owner_user_id = auth.uid()
  or public.is_admin(auth.uid())
);

create policy "Users can create own organizations"
on public.operator_organizations
for insert
to authenticated
with check (
  owner_user_id = auth.uid()
);

create policy "Users can update own organizations"
on public.operator_organizations
for update
to authenticated
using (
  owner_user_id = auth.uid()
  or public.is_admin(auth.uid())
)
with check (
  owner_user_id = auth.uid()
  or public.is_admin(auth.uid())
);

-- HOST APPLICATIONS
create policy "Users can view own host applications"
on public.host_applications
for select
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

create policy "Users can create own host applications"
on public.host_applications
for insert
to authenticated
with check (
  auth.uid() = user_id
);

create policy "Users can update own draft-like host applications"
on public.host_applications
for update
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
)
with check (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

-- ENTERPRISE REQUESTS
create policy "Users can view own enterprise requests"
on public.enterprise_onboarding_requests
for select
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

create policy "Users can create own enterprise requests"
on public.enterprise_onboarding_requests
for insert
to authenticated
with check (
  auth.uid() = user_id
);

create policy "Users can update own enterprise requests"
on public.enterprise_onboarding_requests
for update
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
)
with check (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

-- STATIONS
create policy "Anyone can view public active published stations"
on public.stations
for select
to anon, authenticated
using (
  is_active = true
  and is_published = true
  and access_type = 'public'
);

create policy "Org owners can view own stations"
on public.stations
for select
to authenticated
using (
  public.user_owns_organization(organization_id, auth.uid())
  or created_by = auth.uid()
  or public.is_admin(auth.uid())
);

create policy "Org owners can create stations"
on public.stations
for insert
to authenticated
with check (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Org owners can update stations"
on public.stations
for update
to authenticated
using (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
)
with check (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Org owners can delete stations"
on public.stations
for delete
to authenticated
using (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

-- EVSES
create policy "Anyone can view evses of public stations"
on public.evses
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.stations s
    where s.id = evses.station_id
      and s.is_active = true
      and s.is_published = true
      and s.access_type = 'public'
  )
  or public.user_owns_evse(id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners can create evses"
on public.evses
for insert
to authenticated
with check (
  exists (
    select 1
    from public.stations s
    join public.operator_organizations oo on oo.id = s.organization_id
    where s.id = station_id
      and oo.owner_user_id = auth.uid()
  )
  or public.is_admin(auth.uid())
);

create policy "Owners can update evses"
on public.evses
for update
to authenticated
using (
  public.user_owns_evse(id, auth.uid())
  or public.is_admin(auth.uid())
)
with check (
  public.user_owns_evse(id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners can delete evses"
on public.evses
for delete
to authenticated
using (
  public.user_owns_evse(id, auth.uid())
  or public.is_admin(auth.uid())
);

-- CONNECTORS
create policy "Anyone can view connectors of public stations"
on public.connectors
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.evses e
    join public.stations s on s.id = e.station_id
    where e.id = connectors.evse_id
      and s.is_active = true
      and s.is_published = true
      and s.access_type = 'public'
  )
  or public.user_owns_evse(evse_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners can create connectors"
on public.connectors
for insert
to authenticated
with check (
  public.user_owns_evse(evse_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners can update connectors"
on public.connectors
for update
to authenticated
using (
  public.user_owns_evse(evse_id, auth.uid())
  or public.is_admin(auth.uid())
)
with check (
  public.user_owns_evse(evse_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners can delete connectors"
on public.connectors
for delete
to authenticated
using (
  public.user_owns_evse(evse_id, auth.uid())
  or public.is_admin(auth.uid())
);

-- CHARGER DEVICES
create policy "Owners and admins can view charger devices"
on public.charger_devices
for select
to authenticated
using (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners and admins can create charger devices"
on public.charger_devices
for insert
to authenticated
with check (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

create policy "Owners and admins can update charger devices"
on public.charger_devices
for update
to authenticated
using (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
)
with check (
  public.user_owns_organization(organization_id, auth.uid())
  or public.is_admin(auth.uid())
);

-- CONNECTOR STATUS EVENTS
create policy "Public can view status events for public stations"
on public.connector_status_events
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.connectors c
    join public.evses e on e.id = c.evse_id
    join public.stations s on s.id = e.station_id
    where c.id = connector_status_events.connector_id
      and s.is_active = true
      and s.is_published = true
      and s.access_type = 'public'
  )
  or public.is_admin(auth.uid())
);

create policy "Owners and admins can insert status events"
on public.connector_status_events
for insert
to authenticated
with check (
  exists (
    select 1
    from public.connectors c
    join public.evses e on e.id = c.evse_id
    join public.stations s on s.id = e.station_id
    join public.operator_organizations oo on oo.id = s.organization_id
    where c.id = connector_id
      and oo.owner_user_id = auth.uid()
  )
  or public.is_admin(auth.uid())
);

-- STATION REVIEWS
create policy "Anyone can view station reviews"
on public.station_reviews
for select
to anon, authenticated
using (true);

create policy "Users can create own review"
on public.station_reviews
for insert
to authenticated
with check (
  auth.uid() = user_id
);

create policy "Users can update own review"
on public.station_reviews
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own review"
on public.station_reviews
for delete
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

-- STATION REPORTS
create policy "Users can view own reports"
on public.station_reports
for select
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

create policy "Users can create own reports"
on public.station_reports
for insert
to authenticated
with check (
  auth.uid() = user_id
);

create policy "Admins can update all reports"
on public.station_reports
for update
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

-- APPLICATION DOCUMENTS
create policy "Users can view own application documents"
on public.application_documents
for select
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

create policy "Users can create own application documents"
on public.application_documents
for insert
to authenticated
with check (
  auth.uid() = user_id
);

create policy "Users can delete own application documents"
on public.application_documents
for delete
to authenticated
using (
  auth.uid() = user_id
  or public.is_admin(auth.uid())
);

-- ==========================================
-- STORAGE BUCKET
-- ==========================================

insert into storage.buckets (id, name, public)
values ('application_documents', 'application_documents', false)
on conflict (id) do nothing;

-- Users upload inside folder:
-- application_documents/<auth.uid()>/<filename>

create policy "Users can upload application documents"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'application_documents'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Users can view own application documents in storage"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'application_documents'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Admins can view all application documents in storage"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'application_documents'
  and public.is_admin(auth.uid())
);

create policy "Users can delete own application documents in storage"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'application_documents'
  and auth.uid()::text = (storage.foldername(name))[1]
);
