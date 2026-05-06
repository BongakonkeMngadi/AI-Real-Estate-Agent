alter table public.leads add column if not exists stage text default 'new_lead';
alter table public.leads add column if not exists last_offered_slots jsonb default '[]'::jsonb;
alter table public.leads add column if not exists last_matched_property_ids jsonb default '[]'::jsonb;
alter table public.leads add column if not exists selected_slot jsonb;
alter table public.leads add column if not exists pending_property_id text;
