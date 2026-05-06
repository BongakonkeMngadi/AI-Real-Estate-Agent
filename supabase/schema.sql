create table if not exists public.leads (
  id text primary key,
  name text,
  phone text unique,
  email text,
  budget numeric,
  area text,
  property_type text,
  bedrooms numeric,
  timeline text,
  status text default 'new',
  stage text default 'new_lead',
  last_offered_slots jsonb default '[]'::jsonb,
  last_matched_property_ids jsonb default '[]'::jsonb,
  selected_slot jsonb,
  pending_property_id text,
  temperature text default 'warm',
  last_message text,
  summary text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.conversations (
  id text primary key,
  lead_id text references public.leads(id) on delete cascade,
  direction text not null,
  channel text default 'whatsapp',
  body text,
  media_url text,
  created_at timestamptz default now()
);

create table if not exists public.properties (
  id text primary key,
  title text not null,
  area text,
  property_type text,
  price numeric,
  bedrooms numeric,
  bathrooms numeric,
  parking numeric,
  image_url text,
  url text,
  description text,
  features jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.bookings (
  id text primary key,
  lead_id text references public.leads(id) on delete cascade,
  property_id text references public.properties(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text default 'confirmed',
  calendar_event_id text,
  follow_up_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists leads_phone_idx on public.leads(phone);
create index if not exists conversations_lead_id_idx on public.conversations(lead_id);
create index if not exists bookings_lead_id_idx on public.bookings(lead_id);
create index if not exists properties_search_idx on public.properties(area, property_type, price);
