-- ==============================================================================
-- RAVOO — DYNAMIC SEED (run in Supabase Dashboard -> SQL Editor)
-- ------------------------------------------------------------------------------
-- This script is idempotent: it can be run multiple times.
-- It creates the tables the app reads from, adds permissive demo policies so
-- the public anon key can write (demo only!), and seeds realistic data.
-- ==============================================================================

create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. MISSING TABLES
-- ------------------------------------------------------------------------------

-- Profile columns the pro profile editor writes to.
alter table public.pros add column if not exists owner_name text;
alter table public.pros add column if not exists phone text;

-- Working hours are upserted per pro/day.
create unique index if not exists working_hours_pro_day_key
  on public.working_hours (pro_id, day_of_week);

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

create table if not exists public.pro_client_notes (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_name text not null,
  note text not null default '',
  updated_at timestamptz default now(),
  unique (pro_id, client_name)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  label text not null,
  amount numeric(10, 2) not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  date text not null,
  amount numeric(10, 2) not null default 0,
  status text not null default 'Paid',
  created_at timestamptz default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references public.pros(id) on delete cascade,
  client_name text not null,
  rating int not null default 5 check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz default now()
);

-- ------------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (DEMO: public read + write so the anon key works)
-- ------------------------------------------------------------------------------

alter table public.clients enable row level security;
alter table public.pro_client_notes enable row level security;
alter table public.expenses enable row level security;
alter table public.payouts enable row level security;
alter table public.reviews enable row level security;
alter table public.services enable row level security;
alter table public.working_hours enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.appointments enable row level security;
alter table public.pros enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'clients', 'pro_client_notes', 'expenses', 'payouts', 'reviews',
    'services', 'working_hours', 'portfolio_items', 'appointments', 'pros'
  ]
  loop
    execute format('drop policy if exists "ravoo_demo_all" on public.%I', table_name);
    execute format(
      'create policy "ravoo_demo_all" on public.%I for all using (true) with check (true)',
      table_name
    );
  end loop;
end $$;

-- Realtime for appointments (ignore if already published)
do $$
begin
  alter publication supabase_realtime add table public.appointments;
exception
  when duplicate_object then null;
  when others then null;
end $$;

-- ------------------------------------------------------------------------------
-- 3. PROS
-- ------------------------------------------------------------------------------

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

-- ------------------------------------------------------------------------------
-- 4. SERVICES
-- ------------------------------------------------------------------------------

delete from public.services
where pro_id in (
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

  ('22222222-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Classic manicure', '40 min', 40, 30.00, true),
  ('22222222-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Chrome gel set', '75 min', 75, 55.00, true),
  ('22222222-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Spa pedicure', '50 min', 50, 40.00, true),

  ('33333333-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'Skin fade', '40 min', 40, 28.00, true),
  ('33333333-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'Cut & beard', '55 min', 55, 45.00, true),

  ('44444444-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Nail art set', '70 min', 70, 45.00, true),
  ('44444444-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444', 'Gel extensions', '90 min', 90, 65.00, true),

  ('55555555-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555555', 'Gentleman cut', '45 min', 45, 40.00, true),
  ('55555555-0000-0000-0000-000000000002', '55555555-5555-5555-5555-555555555555', 'Hot towel shave', '35 min', 35, 30.00, true),
  ('55555555-0000-0000-0000-000000000003', '55555555-5555-5555-5555-555555555555', 'Cut + shave', '70 min', 70, 60.00, true)
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 5. WORKING HOURS
-- ------------------------------------------------------------------------------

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

-- ------------------------------------------------------------------------------
-- 6. PORTFOLIO
-- ------------------------------------------------------------------------------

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
   'Hot towel, straight razor, zero rush.', 'Beard', 'Hot towel shave', 30, 320, 26, 4)
on conflict (id) do nothing;

-- ------------------------------------------------------------------------------
-- 7. REVIEWS
-- ------------------------------------------------------------------------------

delete from public.reviews
where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
);

insert into public.reviews (pro_id, client_name, rating, comment) values
  ('11111111-1111-1111-1111-111111111111', 'Youssef M.', 5, 'Best fade in Tunis. Sami really listens and the result is always sharp.'),
  ('11111111-1111-1111-1111-111111111111', 'Karim B.', 5, 'Consistent, fast and friendly. My go-to every three weeks.'),
  ('11111111-1111-1111-1111-111111111111', 'Malek S.', 4, 'Great cut and very careful with sensitive skin.'),
  ('22222222-2222-2222-2222-222222222222', 'Leila B.', 5, 'The chrome set lasted almost four weeks. Beautiful work.'),
  ('22222222-2222-2222-2222-222222222222', 'Sarra K.', 5, 'Precise and gentle. The studio is calm and spotless.'),
  ('33333333-3333-3333-3333-333333333333', 'Amine K.', 5, 'Walked in, got a perfect skin fade. Zero fuss.'),
  ('33333333-3333-3333-3333-333333333333', 'Nader T.', 4, 'Good energy and a clean line-up.'),
  ('44444444-4444-4444-4444-444444444444', 'Meriem R.', 5, 'Nour takes her time and the finish is flawless.'),
  ('55555555-5555-5555-5555-555555555555', 'Mehdi B.', 5, 'The hot towel shave is worth the trip alone.');

-- ------------------------------------------------------------------------------
-- 8. CLIENTS (CRM contacts + historical totals)
-- ------------------------------------------------------------------------------

delete from public.clients
where pro_id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555'
);

insert into public.clients (pro_id, name, phone, email, visits, spent, last_visit) values
  ('11111111-1111-1111-1111-111111111111', 'Youssef M.', '+216 98 112 334', 'youssef@example.com', 14, 520, now()::date - 7),
  ('11111111-1111-1111-1111-111111111111', 'Karim B.', '+216 55 410 220', null, 6, 260, now()::date - 21),
  ('11111111-1111-1111-1111-111111111111', 'Malek S.', '+216 22 908 117', null, 0, 0, null),
  ('11111111-1111-1111-1111-111111111111', 'Mehdi Ben Salem', '+216 50 300 412', 'mehdi@example.com', 9, 380, now()::date - 10),
  ('11111111-1111-1111-1111-111111111111', 'Amine K.', '+216 97 640 218', null, 4, 140, now()::date - 74),
  ('11111111-1111-1111-1111-111111111111', 'Rami H.', '+216 29 551 806', null, 3, 105, now()::date - 88),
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

-- ------------------------------------------------------------------------------
-- 9. PRIVATE CLIENT NOTES
-- ------------------------------------------------------------------------------

delete from public.pro_client_notes
where pro_id in (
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

-- ------------------------------------------------------------------------------
-- 10. EXPENSES & PAYOUTS (Sami)
-- ------------------------------------------------------------------------------

delete from public.expenses where pro_id = '11111111-1111-1111-1111-111111111111';
insert into public.expenses (pro_id, label, amount) values
  ('11111111-1111-1111-1111-111111111111', 'Products & supplies', 120),
  ('11111111-1111-1111-1111-111111111111', 'Shop rent', 650),
  ('11111111-1111-1111-1111-111111111111', 'Marketing', 80);

delete from public.payouts where pro_id = '11111111-1111-1111-1111-111111111111';
insert into public.payouts (pro_id, date, amount, status) values
  ('11111111-1111-1111-1111-111111111111', to_char(now() - interval '7 days', 'YYYY-MM-DD'), 2410, 'Paid'),
  ('11111111-1111-1111-1111-111111111111', to_char(now() - interval '14 days', 'YYYY-MM-DD'), 2185, 'Paid');

-- ------------------------------------------------------------------------------
-- 11. APPOINTMENTS FOR THE CURRENT WEEK
-- ------------------------------------------------------------------------------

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

-- ------------------------------------------------------------------------------
-- 12. REFRESH POSTGREST SCHEMA CACHE
-- ------------------------------------------------------------------------------

notify pgrst, 'reload schema';

-- Done. Reload the app.
