-- ==============================================================================
-- RAVOO — ALL-IN-ONE DATABASE SETUP (SCHEMA + SEED)
-- ==============================================================================
-- Run this script in your Supabase Dashboard:
-- https://supabase.com/dashboard/project/eyzbhvsawmmckijhyaxk/sql/new
-- Paste this entire file into the SQL Editor and click "Run" (Ctrl+Enter).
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

-- 3. PROFILES TABLE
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

-- Automatic trigger for auth signups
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

-- 4. PROS TABLE
create table if not exists public.pros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  slug text unique not null,
  business_name text not null,
  owner_name text,
  phone text,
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

alter table public.pros add column if not exists owner_name text;
alter table public.pros add column if not exists phone text;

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

create unique index if not exists working_hours_pro_day_key
  on public.working_hours (pro_id, day_of_week);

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

-- 9. CLIENT NOTES (Private Pro CRM)
create table if not exists public.pro_client_notes (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_name text not null,
  note text not null default '',
  updated_at timestamptz default now(),
  unique (pro_id, client_name)
);

-- 10. CLIENTS TABLE
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  name text not null,
  phone text default '',
  email text,
  visits int not null default 0,
  spent numeric(10, 2) not null default 0,
  last_visit date,
  created_at timestamptz default now(),
  unique (pro_id, name)
);

-- 11. EXPENSES TABLE
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  label text not null,
  amount numeric(10, 2) not null default 0,
  created_at timestamptz default now()
);

-- 12. PAYOUTS TABLE
create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  date text not null,
  amount numeric(10, 2) not null default 0,
  status text not null default 'Paid',
  created_at timestamptz default now()
);

-- 13. REVIEWS TABLE
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_name text not null,
  rating int not null default 5 check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz default now()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — DEMO ACCESS
-- ==============================================================================

alter table public.profiles enable row level security;
alter table public.pros enable row level security;
alter table public.services enable row level security;
alter table public.working_hours enable row level security;
alter table public.appointments enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.pro_client_notes enable row level security;
alter table public.clients enable row level security;
alter table public.expenses enable row level security;
alter table public.payouts enable row level security;
alter table public.reviews enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'pros', 'services', 'working_hours', 'appointments',
    'portfolio_items', 'pro_client_notes', 'clients', 'expenses', 'payouts', 'reviews'
  ]
  loop
    execute format('drop policy if exists "ravoo_demo_all" on public.%I', table_name);
    execute format(
      'create policy "ravoo_demo_all" on public.%I for all using (true) with check (true)',
      table_name
    );
  end loop;
end $$;

-- Enable Realtime
do $$
begin
  alter publication supabase_realtime add table public.appointments;
exception
  when duplicate_object then null;
  when others then null;
end $$;

-- ==============================================================================
-- SEED DATA
-- ==============================================================================

-- Pros
insert into public.pros (
  id, slug, business_name, owner_name, phone, profession, bio, address, city,
  latitude, longitude, is_paused, buffer_minutes, rating, review_count,
  avatar_url, cover_url
) values
  (
    '11111111-1111-1111-1111-111111111111', 'sami-barber', 'Sami Barber Studio',
    'Sami Ben Ali', '+216 20 111 222', 'Barber',
    'Master barber specializing in precision skin fades, beard sculpting, and modern classic cuts.',
    '14 Avenue Habib Bourguiba, Tunis', 'Tunis', 36.8065, 10.1815, false, 15, 4.90, 128,
    'https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85',
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85'
  ),
  (
    '22222222-2222-2222-2222-222222222222', 'ines-onglerie', 'Ines Onglerie',
    'Ines Trabelsi', '+216 22 333 444', 'Onglerie',
    'Nail artist focused on clean structure, chrome finishes and long-lasting gel sets.',
    '12 Rue de la Liberté, La Marsa', 'La Marsa', 36.8782, 10.3247, false, 10, 4.80, 96,
    'https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=500&q=85',
    'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=85'
  ),
  (
    '33333333-3333-3333-3333-333333333333', 'barber-house-tunis', 'Barber House Tunis',
    'Mehdi Khelifi', '+216 24 555 666', 'Barber',
    'A modern barbershop in the city centre. Walk-ins welcome, appointments preferred.',
    '8 Rue du Caire, Centre Urbain Nord, Tunis', 'Tunis', 36.8451, 10.2062, false, 10, 4.70, 214,
    'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=500&q=85',
    'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=85'
  ),
  (
    '44444444-4444-4444-4444-444444444444', 'nails-by-nour', 'Nails by Nour',
    'Nour Ben Youssef', '+216 26 777 888', 'Onglerie',
    'Soft gel extensions, nail art and spa pedicures in a calm private studio.',
    '3 Rue de Carthage, Carthage', 'Carthage', 36.8528, 10.3233, false, 5, 4.90, 74,
    'https://images.unsplash.com/photo-1607779097040-26e80aa78e66?auto=format&fit=crop&w=500&q=85',
    'https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=1200&q=85'
  ),
  (
    '55555555-5555-5555-5555-555555555555', 'the-gentlemen-club', 'The Gentlemen Club',
    'Karim Mansour', '+216 28 999 000', 'Barber',
    'Classic grooming, hot towel shaves and tailored cuts for men.',
    '21 Avenue de la République, La Marsa', 'La Marsa', 36.8841, 10.3259, false, 15, 4.60, 181,
    'https://images.unsplash.com/photo-1503443207922-dff7d543fd0e?auto=format&fit=crop&w=500&q=85',
    'https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1200&q=85'
  )
on conflict (slug) do update set
  business_name = excluded.business_name,
  owner_name = excluded.owner_name,
  phone = excluded.phone,
  profession = excluded.profession,
  bio = excluded.bio,
  address = excluded.address,
  city = excluded.city,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  rating = excluded.rating,
  review_count = excluded.review_count,
  avatar_url = excluded.avatar_url,
  cover_url = excluded.cover_url;

-- Services
delete from public.services where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
);

insert into public.services (id, pro_id, name, duration, duration_minutes, price, is_active) values
  ('11111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Signature fade', '45 min', 45, 35.00, true),
  ('11111111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Haircut + beard', '60 min', 60, 50.00, true),
  ('11111111-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Beard sculpt', '30 min', 30, 25.00, true),

  ('22222222-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Chrome gel set', '60 min', 60, 55.00, true),
  ('22222222-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Classic manicure', '45 min', 45, 30.00, true),
  ('22222222-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Spa pedicure', '50 min', 50, 40.00, true),

  ('33333333-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'Skin fade', '40 min', 40, 28.00, true),
  ('33333333-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'Cut & beard', '55 min', 55, 45.00, true),

  ('44444444-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Nail art set', '70 min', 70, 45.00, true),
  ('44444444-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444', 'Gel extensions', '90 min', 90, 65.00, true),

  ('55555555-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555', 'Gentleman cut', '45 min', 45, 40.00, true),
  ('55555555-0000-0000-0000-000000000002', '55555555-5555-5555-5555-555555555555', 'Hot towel shave', '35 min', 35, 30.00, true),
  ('55555555-0000-0000-0000-000000000003', '55555555-5555-5555-5555-555555555555', 'Cut + shave', '70 min', 70, 60.00, true)
on conflict (id) do nothing;

-- Working Hours
insert into public.working_hours (pro_id, day_of_week, day_name, start_time, end_time, is_enabled)
select p.id, d.day_of_week, d.day_name,
       case when d.day_of_week = 0 then '10:00' else '09:00' end,
       case when d.day_of_week = 0 then '14:00' else '19:00' end,
       d.day_of_week <> 0
from public.pros p
cross join (values
  (0, 'Sunday'), (1, 'Monday'), (2, 'Tuesday'), (3, 'Wednesday'),
  (4, 'Thursday'), (5, 'Friday'), (6, 'Saturday')
) as d(day_of_week, day_name)
where p.id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
)
on conflict (pro_id, day_of_week) do update set
  day_name = excluded.day_name,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  is_enabled = excluded.is_enabled;

-- Portfolio
delete from public.portfolio_items
where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
);

insert into public.portfolio_items
  (id, pro_id, image, images, caption, album, service, price, views, saves, bookings)
values
  ('11111111-aaaa-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'https://images.unsplash.com/photo-1635273051937-a0ddef9573b6?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1635273051937-a0ddef9573b6?auto=format&fit=crop&w=700&q=85'],
   'Clean skin fade with a soft blend.', 'Fades', 'Signature fade', 35, 420, 38, 6),
  ('11111111-aaaa-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'https://images.unsplash.com/photo-1647140655214-e4a2d914971f?auto=format&fit=crop&w=900&q=85',
   array['https://images.unsplash.com/photo-1647140655214-e4a2d914971f?auto=format&fit=crop&w=900&q=85'],
   'Classic cut, modern finish.', 'Fades', 'Haircut + beard', 50, 530, 52, 8),
  ('11111111-aaaa-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85',
   array['https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85'],
   'Fresh texture and sharp detail.', 'Beard', 'Beard sculpt', 25, 610, 64, 9),
  ('11111111-aaaa-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111',
   'https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85',
   array['https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85'],
   'A timeless cut for every day.', 'Classic', 'Signature fade', 35, 380, 31, 4),

  ('22222222-aaaa-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   'https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=700&q=85'],
   'Soft almond shape with a milky base.', 'Nails', 'Classic manicure', 30, 290, 24, 3),
  ('22222222-aaaa-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222',
   'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=700&q=85'],
   'Chrome finish that catches the light.', 'Nails', 'Chrome gel set', 55, 510, 49, 7),

  ('33333333-aaaa-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333',
   'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=700&q=85'],
   'Sharp line-up, clean neck.', 'Fades', 'Skin fade', 28, 340, 27, 5),
  ('33333333-aaaa-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333',
   'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=700&q=85'],
   'A full grooming reset.', 'Beard', 'Cut & beard', 45, 280, 21, 2),

  ('44444444-aaaa-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444',
   'https://images.unsplash.com/photo-1607779097040-26e80aa78e66?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1607779097040-26e80aa78e66?auto=format&fit=crop&w=700&q=85'],
   'Minimal art, maximum shine.', 'Nails', 'Nail art set', 45, 260, 22, 3),
  ('44444444-aaaa-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444',
   'https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1610992015732-2449b76344bc?auto=format&fit=crop&w=700&q=85'],
   'Long gel extensions with a natural finish.', 'Nails', 'Gel extensions', 65, 390, 35, 6),

  ('55555555-aaaa-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555',
   'https://images.unsplash.com/photo-1503443207922-dff7d543fd0e?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1503443207922-dff7d543fd0e?auto=format&fit=crop&w=700&q=85'],
   'Old-school shape, new-school finish.', 'Classic', 'Gentleman cut', 40, 470, 41, 6),
  ('55555555-aaaa-0000-0000-000000000002', '55555555-5555-5555-5555-555555555555',
   'https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=700&q=85',
   array['https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=700&q=85'],
   'Hot towel shave and beard oil treatment.', 'Beard', 'Hot towel shave', 30, 350, 32, 4)
on conflict (id) do nothing;

-- Reviews
delete from public.reviews
where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
);

insert into public.reviews (pro_id, client_name, rating, comment, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'Youssef M.', 5, 'Best fade in Tunis by a mile. Always on time, sharp lines every time.', now() - interval '2 days'),
  ('11111111-1111-1111-1111-111111111111', 'Karim B.', 5, 'Sami is an artist. Beard sculpt and hair were flawless.', now() - interval '5 days'),
  ('11111111-1111-1111-1111-111111111111', 'Malek S.', 5, 'Super clean studio, great vibe, definitely my new regular barber.', now() - interval '9 days'),
  ('22222222-2222-2222-2222-222222222222', 'Leila Ben Salem', 5, 'Ines takes her time and the chrome finish lasted 4 weeks with zero lifting.', now() - interval '3 days'),
  ('22222222-2222-2222-2222-222222222222', 'Sarra K.', 5, 'The spa pedicure was heavenly. Very professional and spotless studio.', now() - interval '7 days'),
  ('33333333-3333-3333-3333-333333333333', 'Sofiane R.', 5, 'Quick, precise and great price. Centre Urbain Nord location is super convenient.', now() - interval '4 days'),
  ('44444444-4444-4444-4444-444444444444', 'Meriem R.', 5, 'Nour is brilliant at minimal nail art. Calm, beautiful studio in Carthage.', now() - interval '6 days'),
  ('55555555-5555-5555-5555-555555555555', 'Mehdi B.', 5, 'The hot towel shave is unmatched. True old-school barber experience.', now() - interval '8 days');

-- Clients CRM
insert into public.clients (pro_id, name, phone, email, visits, spent, last_visit) values
  ('11111111-1111-1111-1111-111111111111', 'Youssef M.', '+216 21 000 111', 'youssef@example.com', 12, 420, now()::date - 2),
  ('11111111-1111-1111-1111-111111111111', 'Karim B.', '+216 23 456 789', 'karim.b@example.com', 6, 300, now()::date - 7),
  ('11111111-1111-1111-1111-111111111111', 'Malek S.', '+216 25 112 233', null, 4, 140, now()::date - 14),
  ('11111111-1111-1111-1111-111111111111', 'Mehdi Ben Salem', '+216 29 888 777', 'mehdi.bs@example.com', 9, 450, now()::date - 4),
  ('11111111-1111-1111-1111-111111111111', 'Nader T.', '+216 93 220 471', null, 2, 60, now()::date - 30),
  ('22222222-2222-2222-2222-222222222222', 'Leila Ben Salem', '+216 22 345 678', 'leila@example.com', 8, 340, now()::date - 12),
  ('22222222-2222-2222-2222-222222222222', 'Sarra K.', '+216 24 778 901', null, 5, 210, now()::date - 40),
  ('33333333-3333-3333-3333-333333333333', 'Sofiane R.', '+216 51 226 780', null, 11, 395, now()::date - 5),
  ('44444444-4444-4444-4444-444444444444', 'Meriem R.', '+216 27 330 654', null, 6, 270, now()::date - 18),
  ('55555555-5555-5555-5555-555555555555', 'Mehdi B.', '+216 99 441 208', null, 7, 310, now()::date - 9)
on conflict (pro_id, name) do update set
  phone = excluded.phone,
  email = excluded.email,
  visits = excluded.visits,
  spent = excluded.spent,
  last_visit = excluded.last_visit;

-- Notes
delete from public.pro_client_notes where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333'
);

insert into public.pro_client_notes (pro_id, client_name, note) values
  ('11111111-1111-1111-1111-111111111111', 'Youssef M.', 'Low skin fade, #1 on the sides. Prefers matte wax.'),
  ('11111111-1111-1111-1111-111111111111', 'Malek S.', 'Sensitive skin: use the hypoallergenic aftershave.'),
  ('11111111-1111-1111-1111-111111111111', 'Mehdi Ben Salem', 'Books every other Thursday. Likes a sharp part.'),
  ('22222222-2222-2222-2222-222222222222', 'Leila Ben Salem', 'Prefers almond shape and a milky base. No dark colours.'),
  ('33333333-3333-3333-3333-333333333333', 'Sofiane R.', 'Number 2 on top, taper the neckline.');

-- Expenses & Payouts (Sami)
delete from public.expenses where pro_id = '11111111-1111-1111-1111-111111111111';
insert into public.expenses (pro_id, label, amount) values
  ('11111111-1111-1111-1111-111111111111', 'Products & supplies', 120),
  ('11111111-1111-1111-1111-111111111111', 'Shop rent', 650),
  ('11111111-1111-1111-1111-111111111111', 'Marketing', 80);

delete from public.payouts where pro_id = '11111111-1111-1111-1111-111111111111';
insert into public.payouts (pro_id, date, amount, status) values
  ('11111111-1111-1111-1111-111111111111', to_char(now() - interval '7 days', 'YYYY-MM-DD'), 2410, 'Paid'),
  ('11111111-1111-1111-1111-111111111111', to_char(now() - interval '14 days', 'YYYY-MM-DD'), 2185, 'Paid');

-- Appointments for current week
with week as (
  select date_trunc('week', now())::date as monday
), seed (
  id, pro_id, client_name, service_name, day_offset, time, price, status, notes, is_block
) as (
  values
    ('aaaaaaaa-0000-0000-0000-000000000001'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Youssef M.', 'Signature fade', 0, '09:30', 35.00, 'Done'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000002'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Karim B.', 'Haircut + beard', 0, '11:00', 50.00, 'Done'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000003'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Amine K.', 'Signature fade', 0, '16:00', 35.00, 'No-show'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000004'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Youssef M.', 'Signature fade', 1, '09:00', 35.00, 'Done'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000005'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Karim B.', 'Haircut + beard', 1, '10:00', 50.00, 'In progress'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000006'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Malek S.', 'Beard sculpt', 1, '11:30', 25.00, 'Confirmed'::public.appointment_status, 'First visit, sensitive skin'::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000007'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Blocked', 'Lunch break', 1, '13:00', 0.00, 'Confirmed'::public.appointment_status, null::text, true),
    ('aaaaaaaa-0000-0000-0000-000000000008'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Mehdi Ben Salem', 'Haircut + beard', 1, '14:30', 50.00, 'Pending'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000009'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Nader T.', 'Signature fade', 1, '16:00', 35.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000010'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Sofiane R.', 'Signature fade', 2, '10:30', 35.00, 'Pending'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000011'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Youssef M.', 'Beard sculpt', 2, '15:00', 25.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000012'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Karim B.', 'Signature fade', 3, '09:30', 35.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000013'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Mehdi Ben Salem', 'Haircut + beard', 3, '12:00', 50.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000014'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Nader T.', 'Beard sculpt', 4, '17:00', 25.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000015'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Amine K.', 'Haircut + beard', 5, '10:00', 50.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000016'::uuid, '11111111-1111-1111-1111-111111111111'::uuid, 'Malek S.', 'Signature fade', 5, '14:00', 35.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000017'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'Leila Ben Salem', 'Chrome gel set', 1, '15:00', 55.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000018'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, 'Sarra K.', 'Classic manicure', 3, '11:00', 30.00, 'Pending'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000019'::uuid, '33333333-3333-3333-3333-333333333333'::uuid, 'Sofiane R.', 'Skin fade', 2, '14:00', 28.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000020'::uuid, '44444444-4444-4444-4444-444444444444'::uuid, 'Meriem R.', 'Nail art set', 4, '10:00', 45.00, 'Confirmed'::public.appointment_status, null::text, false),
    ('aaaaaaaa-0000-0000-0000-000000000021'::uuid, '55555555-5555-5555-5555-555555555555'::uuid, 'Mehdi B.', 'Hot towel shave', 5, '12:00', 30.00, 'Confirmed'::public.appointment_status, null::text, false)
)
insert into public.appointments (
  id, pro_id, client_name, service_name, day, time, price, status, is_block, notes
)
select
  seed.id,
  seed.pro_id,
  seed.client_name,
  seed.service_name,
  trim(to_char(week.monday + seed.day_offset, 'Dy')) || ' ' ||
    to_char(week.monday + seed.day_offset, 'FMDD'),
  seed.time,
  seed.price,
  seed.status,
  seed.is_block,
  seed.notes
from seed
cross join week
on conflict (id) do nothing;

-- 14. REFRESH SCHEMA CACHE
notify pgrst, 'reload schema';
