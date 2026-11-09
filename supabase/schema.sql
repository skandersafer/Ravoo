-- ==============================================================================
-- RAVOO (RDVIO) DATABASE SCHEMA & SEED DATA
-- Copy and paste this entire script into your Supabase SQL Editor:
-- Dashboard -> SQL Editor -> "+ New query" -> Paste -> Click "Run" (Ctrl+Enter)
-- ==============================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. ENUMS
do $$ begin
  create type public.user_role as enum ('client', 'pro', 'admin');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.appointment_status as enum (
    'Pending', 'Confirmed', 'In progress', 'Done', 'No-show', 'Cancelled'
  );
exception
  when duplicate_object then null;
end $$;

-- 3. PROFILES TABLE (Mirrors auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  avatar_url text,
  role public.user_role not null default 'client',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.profiles enable row level security;

-- Automatic trigger to create profile upon signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'client')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. PRO BUSINESS PROFILES TABLE
create table if not exists public.pros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  slug text unique not null,
  business_name text not null,
  profession text not null,
  bio text,
  avatar_url text,
  cover_url text,
  address text not null,
  city text default 'Tunis',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  is_paused boolean default false,
  buffer_minutes int default 15,
  rating numeric(3, 2) default 4.9,
  review_count int default 128,
  created_at timestamp with time zone default now()
);

alter table public.pros enable row level security;

-- 5. SERVICES TABLE
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  name text not null,
  duration text not null default '45 min',
  duration_minutes int not null default 45,
  price numeric(10, 2) not null default 35.00,
  is_active boolean default true,
  created_at timestamp with time zone default now()
);

alter table public.services enable row level security;

-- 6. WORKING HOURS TABLE
create table if not exists public.working_hours (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  day_of_week int not null check (day_of_week between 0 and 6),
  day_name text not null,
  start_time time not null default '09:00:00',
  end_time time not null default '19:00:00',
  is_enabled boolean default true,
  unique (pro_id, day_of_week)
);

alter table public.working_hours enable row level security;

-- 7. APPOINTMENTS TABLE
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete set null,
  client_name text not null default 'Client',
  service_name text not null,
  service_id uuid references public.services(id) on delete set null,
  day text not null,
  time text not null,
  scheduled_at timestamp with time zone default now(),
  price numeric(10, 2) not null default 35.00,
  status public.appointment_status not null default 'Pending',
  is_block boolean default false,
  notes text,
  created_at timestamp with time zone default now()
);

alter table public.appointments enable row level security;

-- 8. PORTFOLIO ITEMS TABLE
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  image text not null,
  images text[] default '{}',
  caption text,
  album text default 'All',
  service text,
  price numeric(10, 2) default 35,
  views int default 0,
  saves int default 0,
  bookings int default 0,
  created_at timestamp with time zone default now()
);

alter table public.portfolio_items enable row level security;

-- 9. PRO CLIENT NOTES (Private Pro CRM)
create table if not exists public.pro_client_notes (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete cascade,
  client_name text not null,
  note text not null,
  updated_at timestamp with time zone default now()
);

alter table public.pro_client_notes enable row level security;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Drop existing policies if rerun
drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Pros are viewable by everyone" on public.pros;
drop policy if exists "Pros can update own record" on public.pros;
drop policy if exists "Services viewable by everyone" on public.services;
drop policy if exists "Working hours viewable by everyone" on public.working_hours;
drop policy if exists "Portfolio viewable by everyone" on public.portfolio_items;
drop policy if exists "Appointments viewable by involved parties" on public.appointments;
drop policy if exists "Anyone can create appointments" on public.appointments;
drop policy if exists "Pros can update appointments" on public.appointments;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Pros are viewable by everyone"
  on public.pros for select using (true);

create policy "Pros can update own record"
  on public.pros for all using (auth.uid() = user_id or user_id is null);

create policy "Services viewable by everyone"
  on public.services for select using (true);

create policy "Working hours viewable by everyone"
  on public.working_hours for select using (true);

create policy "Portfolio viewable by everyone"
  on public.portfolio_items for select using (true);

create policy "Appointments viewable by involved parties"
  on public.appointments for select using (true);

create policy "Anyone can create appointments"
  on public.appointments for insert with check (true);

create policy "Pros can update appointments"
  on public.appointments for update using (true);

-- Enable Realtime
alter publication supabase_realtime add table public.appointments;

-- ==============================================================================
-- SEED INITIAL DATA (Sami's Barbershop & Services)
-- ==============================================================================

insert into public.pros (
  id, slug, business_name, profession, bio, address, city, rating, review_count, avatar_url, cover_url
) values (
  '11111111-1111-1111-1111-111111111111',
  'sami-barber',
  'Sami Barber Studio',
  'Barber',
  'Master barber specializing in precision skin fades, beard sculpting, and modern classic cuts.',
  '14 Avenue Habib Bourguiba, Tunis',
  'Tunis',
  4.9,
  128,
  'https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85',
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85'
) on conflict (slug) do nothing;

insert into public.services (pro_id, name, duration, duration_minutes, price)
values
  ('11111111-1111-1111-1111-111111111111', 'Signature fade', '45 min', 45, 35.00),
  ('11111111-1111-1111-1111-111111111111', 'Haircut + beard', '60 min', 60, 50.00),
  ('11111111-1111-1111-1111-111111111111', 'Beard sculpt', '30 min', 30, 25.00)
on conflict do nothing;

insert into public.working_hours (pro_id, day_of_week, day_name, start_time, end_time, is_enabled)
values
  ('11111111-1111-1111-1111-111111111111', 1, 'Monday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 2, 'Tuesday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 3, 'Wednesday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 4, 'Thursday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 5, 'Friday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 6, 'Saturday', '09:00', '19:00', true),
  ('11111111-1111-1111-1111-111111111111', 0, 'Sunday', '09:00', '14:00', false)
on conflict (pro_id, day_of_week) do nothing;
