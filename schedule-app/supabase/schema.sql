-- Run this in your Supabase project's SQL editor (Database > SQL Editor > New query)

-- One row per person, linked to their Supabase Auth account
create table profiles (
  id uuid references auth.users(id) primary key,
  name text not null,
  timezone text not null -- IANA timezone name, e.g. 'America/Toronto', 'Asia/Kolkata'
);

-- The actual schedule
create table events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) not null,
  title text not null,
  description text,
  start_time timestamptz not null,
  end_time timestamptz,
  created_at timestamptz not null default now()
);

-- Turn on row-level security (required by Supabase)
alter table profiles enable row level security;
alter table events enable row level security;

-- Since this app is only for the two of you, any signed-in user can read/write everything
create policy "authenticated users can manage profiles"
  on profiles for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "authenticated users can manage events"
  on events for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
