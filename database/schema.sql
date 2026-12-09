-- ====================================================================
-- SOFTLINK Supabase Full Database Schema & RLS Policies
-- ====================================================================

-- 1. Extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- 2. Admins Table
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

grant execute on function public.is_admin to anon, authenticated, service_role;

drop policy if exists "Admins can view admins" on public.admins;
create policy "Admins can view admins" on public.admins
  for select using (public.is_admin());

drop policy if exists "Admins can insert admins" on public.admins;
create policy "Admins can insert admins" on public.admins
  for insert with check (public.is_admin());

drop policy if exists "Admins can delete admins" on public.admins;
create policy "Admins can delete admins" on public.admins
  for delete using (public.is_admin());

-- 3. Projects Table (Portfolio)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  cat text not null check (cat in ('mobile', 'web', 'video', 'design')),
  title varchar(120) not null,
  description varchar(600) default '',
  tags text[] default '{}',
  image_path text default '',
  video_path text default '',
  featured boolean default false,
  is_sample boolean default false,
  sort_order int default 0,
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects" on public.projects
  for select using (true);

drop policy if exists "Admin insert projects" on public.projects;
create policy "Admin insert projects" on public.projects
  for insert with check (public.is_admin());

drop policy if exists "Admin update projects" on public.projects;
create policy "Admin update projects" on public.projects
  for update using (public.is_admin());

drop policy if exists "Admin delete projects" on public.projects;
create policy "Admin delete projects" on public.projects
  for delete using (public.is_admin());

-- 3b. Live Projects Table (Clickable external live preview links)
create table if not exists public.live_projects (
  id uuid primary key default gen_random_uuid(),
  title varchar(120) not null,
  url text not null check (url ~* '^https?://'),
  category varchar(60) default 'Website',
  description varchar(400) default '',
  sort_order int default 0,
  created_at timestamptz not null default now()
);
alter table public.live_projects enable row level security;

drop policy if exists "Public read live_projects" on public.live_projects;
create policy "Public read live_projects" on public.live_projects
  for select using (true);

drop policy if exists "Admin insert live_projects" on public.live_projects;
create policy "Admin insert live_projects" on public.live_projects
  for insert with check (public.is_admin());

drop policy if exists "Admin update live_projects" on public.live_projects;
create policy "Admin update live_projects" on public.live_projects
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin delete live_projects" on public.live_projects;
create policy "Admin delete live_projects" on public.live_projects
  for delete using (public.is_admin());

-- 4. Clients Table ("We worked with these companies")
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  logo_path text not null,
  sort_order int default 0,
  created_at timestamptz not null default now()
);
alter table public.clients enable row level security;

drop policy if exists "Public read clients" on public.clients;
create policy "Public read clients" on public.clients
  for select using (true);

drop policy if exists "Admin insert clients" on public.clients;
create policy "Admin insert clients" on public.clients
  for insert with check (public.is_admin());

drop policy if exists "Admin update clients" on public.clients;
create policy "Admin update clients" on public.clients
  for update using (public.is_admin());

drop policy if exists "Admin delete clients" on public.clients;
create policy "Admin delete clients" on public.clients
  for delete using (public.is_admin());

-- 5. Reviews Table (Customer Reviews)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name varchar(60) not null check (char_length(trim(name)) >= 2),
  company varchar(80) default '',
  rating int not null check (rating >= 1 and rating <= 5),
  body text not null check (char_length(trim(body)) >= 10 and char_length(body) <= 800),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;

drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews
  for select using (status = 'approved' or public.is_admin());

drop policy if exists "Public insert pending reviews" on public.reviews;
create policy "Public insert pending reviews" on public.reviews
  for insert with check (status = 'pending' or public.is_admin());

drop policy if exists "Admin update reviews" on public.reviews;
create policy "Admin update reviews" on public.reviews
  for update using (public.is_admin());

drop policy if exists "Admin delete reviews" on public.reviews;
create policy "Admin delete reviews" on public.reviews
  for delete using (public.is_admin());

-- 6. Inquiries Table (Contact Form Leads)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  name varchar(80) not null check (char_length(trim(name)) >= 2),
  email varchar(120) not null check (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  phone varchar(40) default '',
  location varchar(80) default '',
  message text not null check (char_length(trim(message)) >= 10 and char_length(message) <= 3000),
  status text not null default 'new' check (status in ('new', 'contacted', 'converted', 'closed')),
  notes text default '',
  source jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.inquiries enable row level security;

create or replace function public.set_inquiry_ref()
returns trigger
language plpgsql
as $$
declare
  today_str text;
  rand_suffix text;
begin
  if new.ref is null or trim(new.ref) = '' then
    today_str := to_char(now(), 'YYYYMMDD');
    rand_suffix := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));
    new.ref := 'INQ-' || today_str || '-' || rand_suffix;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_inquiry_ref on public.inquiries;
create trigger trg_set_inquiry_ref
  before insert on public.inquiries
  for each row
  execute function public.set_inquiry_ref();

drop policy if exists "Admin all inquiries" on public.inquiries;
create policy "Admin all inquiries" on public.inquiries
  for all using (public.is_admin());

-- Secure RPC to submit contact inquiries (callable by public anon & authenticated)
create or replace function public.submit_inquiry(
  p_name text,
  p_email text,
  p_phone text default '',
  p_location text default '',
  p_message text default '',
  p_website text default '',
  p_source jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inq public.inquiries%rowtype;
  clean_name text := trim(coalesce(p_name, ''));
  clean_email text := trim(lower(coalesce(p_email, '')));
  clean_phone text := trim(coalesce(p_phone, ''));
  clean_location text := trim(coalesce(p_location, ''));
  clean_msg text := trim(coalesce(p_message, ''));
begin
  -- Honeypot check: bots fill hidden website field
  if p_website is not null and trim(p_website) <> '' then
    return jsonb_build_object('ok', true, 'id', 'INQ-OK');
  end if;

  -- Validate inputs
  if char_length(clean_name) < 2 then
    raise exception 'Please enter your name.';
  end if;
  if clean_email !~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Please enter a valid email.';
  end if;
  if char_length(clean_msg) < 10 then
    raise exception 'Please describe your project (10+ characters).';
  end if;

  insert into public.inquiries (name, email, phone, location, message, source)
  values (
    substr(clean_name, 1, 80),
    substr(clean_email, 1, 120),
    substr(clean_phone, 1, 40),
    substr(clean_location, 1, 80),
    substr(clean_msg, 1, 3000),
    coalesce(p_source, '{}'::jsonb)
  )
  returning * into v_inq;

  return jsonb_build_object('ok', true, 'id', v_inq.ref, 'ref', v_inq.ref);
end;
$$;

grant execute on function public.submit_inquiry to anon, authenticated, service_role;

-- 7. Orders & Payments Tables (Client Projects & Invoicing)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  client_name varchar(80) not null,
  client_email varchar(120) default '',
  title varchar(140) not null,
  service text not null default 'web' check (service in ('mobile', 'web', 'video', 'design')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  total numeric(12,2) not null default 0 check (total >= 0),
  start_date text default '',
  due_date text default '',
  notes text default '',
  inquiry_id text default '',
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;

drop policy if exists "Admin all orders" on public.orders;
create policy "Admin all orders" on public.orders
  for all using (public.is_admin());

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  paid_on text not null default to_char(now(), 'YYYY-MM-DD'),
  note varchar(200) default '',
  created_at timestamptz not null default now()
);
alter table public.payments enable row level security;

drop policy if exists "Admin all payments" on public.payments;
create policy "Admin all payments" on public.payments
  for all using (public.is_admin());

-- 8. Live Chat Sessions & Messages
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null default auth.uid(),
  name varchar(60) not null check (char_length(trim(name)) >= 2),
  email varchar(120) default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  last_message_at timestamptz not null default now(),
  unread_admin int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.chat_sessions enable row level security;

drop policy if exists "Visitor view own session" on public.chat_sessions;
create policy "Visitor view own session" on public.chat_sessions
  for select using (visitor_id = auth.uid() or public.is_admin());

drop policy if exists "Visitor create own session" on public.chat_sessions;
create policy "Visitor create own session" on public.chat_sessions
  for insert with check (visitor_id = auth.uid() or public.is_admin());

drop policy if exists "Visitor update own session" on public.chat_sessions;
create policy "Visitor update own session" on public.chat_sessions
  for update using (visitor_id = auth.uid() or public.is_admin());

drop policy if exists "Admin delete chat session" on public.chat_sessions;
create policy "Admin delete chat session" on public.chat_sessions
  for delete using (public.is_admin());

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  sender text not null check (sender in ('client', 'admin')),
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 1000),
  read_at timestamptz default null,
  created_at timestamptz not null default now()
);
alter table public.chat_messages enable row level security;

drop policy if exists "Visitor view session messages" on public.chat_messages;
create policy "Visitor view session messages" on public.chat_messages
  for select using (
    exists (
      select 1 from public.chat_sessions s
      where s.id = chat_messages.session_id
      and (s.visitor_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Send message policy" on public.chat_messages;
create policy "Send message policy" on public.chat_messages
  for insert with check (
    (sender = 'client' and exists (
      select 1 from public.chat_sessions s
      where s.id = chat_messages.session_id
      and s.visitor_id = auth.uid()
      and s.status = 'open'
    ))
    or
    (sender = 'admin' and public.is_admin())
  );

drop policy if exists "Update chat message" on public.chat_messages;
create policy "Update chat message" on public.chat_messages
  for update using (
    public.is_admin() or exists (
      select 1 from public.chat_sessions s
      where s.id = chat_messages.session_id and s.visitor_id = auth.uid()
    )
  );

drop policy if exists "Admin delete chat message" on public.chat_messages;
create policy "Admin delete chat message" on public.chat_messages
  for delete using (public.is_admin());

-- 9. Admin Earnings Function
create or replace function public.admin_earnings()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_confirmed_val numeric(12,2) := 0;
  v_received numeric(12,2) := 0;
  v_outstanding numeric(12,2) := 0;
  v_this_month numeric(12,2) := 0;
  v_confirmed_cnt int := 0;
  v_by_month jsonb := '[]'::jsonb;
  v_by_service jsonb := '{}'::jsonb;
  cur_month text;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  -- Confirmed project value (sum of total for confirmed, in_progress, completed)
  select coalesce(sum(total), 0), count(*)
  into v_confirmed_val, v_confirmed_cnt
  from public.orders
  where status in ('confirmed', 'in_progress', 'completed');

  -- Total received from all payments
  select coalesce(sum(amount), 0)
  into v_received
  from public.payments;

  -- Outstanding balance
  v_outstanding := greatest(0, v_confirmed_val - v_received);

  -- Current month received
  cur_month := to_char(now(), 'YYYY-MM');
  select coalesce(sum(amount), 0)
  into v_this_month
  from public.payments
  where substr(paid_on, 1, 7) = cur_month;

  -- Last 6 months breakdown
  with months as (
    select to_char(date_trunc('month', now() - (i || ' month')::interval), 'YYYY-MM') as m
    from generate_series(5, 0, -1) as i
  ),
  monthly_sums as (
    select m.m as month, coalesce(sum(p.amount), 0) as amount
    from months m
    left join public.payments p on substr(p.paid_on, 1, 7) = m.m
    group by m.m
    order by m.m asc
  )
  select jsonb_agg(jsonb_build_object('month', month, 'amount', amount))
  into v_by_month
  from monthly_sums;

  -- By service breakdown
  with svc_sums as (
    select o.service,
           coalesce(sum(o.total), 0) as val,
           count(distinct o.id) as cnt,
           coalesce(sum(p.amount), 0) as rec
    from public.orders o
    left join public.payments p on p.order_id = o.id
    where o.status in ('confirmed', 'in_progress', 'completed')
    group by o.service
  )
  select coalesce(jsonb_object_agg(service, jsonb_build_object('value', val, 'received', rec, 'count', cnt)), '{}'::jsonb)
  into v_by_service
  from svc_sums;

  return jsonb_build_object(
    'confirmedValue', v_confirmed_val,
    'received', v_received,
    'outstanding', v_outstanding,
    'thisMonth', v_this_month,
    'confirmedCount', v_confirmed_cnt,
    'byMonth', coalesce(v_by_month, '[]'::jsonb),
    'byService', coalesce(v_by_service, '{}'::jsonb)
  );
end;
$$;

grant execute on function public.admin_earnings to authenticated, service_role;

-- 10. Admin Summary Stats Function
create or replace function public.admin_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unread_chats int := 0;
  v_new_inquiries int := 0;
  v_pending_reviews int := 0;
  v_projects_count int := 0;
  v_clients_count int := 0;
  v_active_orders int := 0;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  select count(*) into v_unread_chats from public.chat_sessions where unread_admin > 0;
  select count(*) into v_new_inquiries from public.inquiries where status = 'new';
  select count(*) into v_pending_reviews from public.reviews where status = 'pending';
  select count(*) into v_projects_count from public.projects;
  select count(*) into v_clients_count from public.clients;
  select count(*) into v_active_orders from public.orders where status in ('confirmed', 'in_progress');

  return jsonb_build_object(
    'unreadChats', v_unread_chats,
    'newInquiries', v_new_inquiries,
    'pendingReviews', v_pending_reviews,
    'projects', v_projects_count,
    'clients', v_clients_count,
    'activeOrders', v_active_orders
  );
end;
$$;

grant execute on function public.admin_summary to authenticated, service_role;

-- 10b. Table-level GRANTs (required for RLS policies to work with anon role)
grant usage on schema public to anon, authenticated;

-- Public can read projects, clients, reviews
grant select on public.projects to anon, authenticated;
grant select on public.live_projects to anon, authenticated;
grant select on public.clients to anon, authenticated;
grant select on public.reviews to anon, authenticated;

-- Public can insert contact form inquiries
grant insert on public.inquiries to anon, authenticated;
grant select on public.inquiries to authenticated;

-- Public can insert reviews (pending approval)
grant insert on public.reviews to anon, authenticated;

-- Chat: anon visitors can create/read their own sessions & messages
grant insert, select, update on public.chat_sessions to anon, authenticated;
grant insert, select, update on public.chat_messages to anon, authenticated;

-- Authenticated (admin) gets full access to all tables
grant all on public.admins to authenticated;
grant all on public.projects to authenticated;
grant all on public.live_projects to authenticated, service_role;
grant all on public.clients to authenticated;
grant all on public.reviews to authenticated;
grant all on public.inquiries to authenticated;
grant all on public.orders to authenticated;
grant all on public.payments to authenticated;
grant all on public.chat_sessions to authenticated;
grant all on public.chat_messages to authenticated;

-- Service role full access
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- 11. Storage Policies for Buckets
-- Ensure buckets exist (handled via Storage API or insert)
insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('client-logos', 'client-logos', true)
on conflict (id) do update set public = true;

-- Public read on storage objects
drop policy if exists "Public Access Project Media" on storage.objects;
create policy "Public Access Project Media" on storage.objects
  for select using (bucket_id = 'project-media');

drop policy if exists "Public Access Client Logos" on storage.objects;
create policy "Public Access Client Logos" on storage.objects
  for select using (bucket_id = 'client-logos');

-- Admin write/delete on storage objects
drop policy if exists "Admin Upload Project Media" on storage.objects;
create policy "Admin Upload Project Media" on storage.objects
  for insert with check (bucket_id = 'project-media' and public.is_admin());

drop policy if exists "Admin Update Project Media" on storage.objects;
create policy "Admin Update Project Media" on storage.objects
  for update using (bucket_id = 'project-media' and public.is_admin());

drop policy if exists "Admin Delete Project Media" on storage.objects;
create policy "Admin Delete Project Media" on storage.objects
  for delete using (bucket_id = 'project-media' and public.is_admin());

drop policy if exists "Admin Upload Client Logos" on storage.objects;
create policy "Admin Upload Client Logos" on storage.objects
  for insert with check (bucket_id = 'client-logos' and public.is_admin());

drop policy if exists "Admin Update Client Logos" on storage.objects;
create policy "Admin Update Client Logos" on storage.objects
  for update using (bucket_id = 'client-logos' and public.is_admin());

drop policy if exists "Admin Delete Client Logos" on storage.objects;
create policy "Admin Delete Client Logos" on storage.objects
  for delete using (bucket_id = 'client-logos' and public.is_admin());

-- 12. Enable Realtime Publications
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_sessions'
  ) then
    alter publication supabase_realtime add table public.chat_sessions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
exception when others then
  null;
end $$;

-- 13. Auto-register provisioned Super Admin
insert into public.admins (user_id)
values ('b05c2f4f-a8f4-4368-8b02-3204e7aa791e')
on conflict (user_id) do nothing;

-- ==============================================
-- Seed Data for Clients and Complete Projects Portfolio
-- ==============================================

INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('Barcelona Taxi Transfer', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/d6951a4e792aeda45fe691fa87044369.png', 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('Five Guys Kitchen', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/003f516600596f5a2fee7c17a4d33830.png', 2)
ON CONFLICT DO NOTHING;

INSERT INTO public.clients (name, logo_path, sort_order)
VALUES ('My Car Wash', 'https://sjixrcplargywolkldwe.supabase.co/storage/v1/object/public/client-logos/85a96431712579bfb8e275b87ec8c1c3.png', 3)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('mobile', 'Flutter E-Commerce App', 'High-performance shopping app with secure authentication, category browsing, cart management, and order tracking.', ARRAY['Flutter', 'Dart', 'E-Commerce', 'REST API']::text[], 'projects/app developer & web developer/ecommerce app.jpeg', '', true, false, 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('web', 'Barcelona Taxi Transfer', 'Comprehensive airport transfer and city taxi booking platform with interactive fleet showcase and instant reservation.', ARRAY['Next.js', 'Web Development', 'Booking System', 'Responsive']::text[], 'projects/app developer & web developer/Barcelona Taxi Transfer 1.png', '', true, false, 2)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('mobile', 'College Alert System', 'Campus notification and emergency communication platform providing real-time alerts and notices to students and faculty.', ARRAY['Flutter', 'Firebase', 'Push Notifications', 'Mobile App']::text[], 'projects/app developer & web developer/collage alert app.jpeg', '', true, false, 3)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('web', 'Five Guys Kitchen Website', 'Interactive restaurant branding and digital menu portal featuring dynamic food showcases and location information.', ARRAY['Web Design', 'UI/UX', 'JavaScript', 'Menu Showcase']::text[], 'projects/app developer & web developer/five guys 1.jpeg', 'projects/app developer & web developer/five guys video.mp4', false, false, 4)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('mobile', 'Digital Art Gallery App', 'Curated virtual art gallery application connecting independent digital artists with art collectors worldwide.', ARRAY['Flutter', 'UI/UX', 'Mobile App', 'Art Showcase']::text[], 'projects/app developer & web developer/art gallery 1.jpeg', '', false, false, 5)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('mobile', 'Global Time Zone Pro', 'Utility application featuring interactive world clock, timezone conversion, meeting planner, and offline search.', ARRAY['Flutter', 'Mobile', 'Timezone', 'Utility']::text[], 'projects/app developer & web developer/time zone 1.jpeg', '', false, false, 6)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('mobile', 'NDSA Community App', 'Community mobile platform with member directory, announcement feeds, event registration, and group chat.', ARRAY['Mobile App', 'Android', 'Community', 'Cross-Platform']::text[], 'projects/app developer & web developer/ndsa app.jpeg', '', false, false, 7)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Commercial Product Reel', 'Cinematic promotional commercial edit highlighting product features, sound design, and motion titles.', ARRAY['Premiere Pro', 'Commercial', 'Sound Design', 'Color Grading']::text[], '', 'projects/video editor/vid4.mp4', true, false, 10)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Fast-Paced Promo Reel', 'High-energy studio showcase featuring dynamic motion transitions, rhythmic cuts, and modern aesthetic styling.', ARRAY['After Effects', 'Transitions', 'Fast Cut', 'Sound Design']::text[], '', 'projects/video editor/vid6.mp4', true, false, 11)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Motion Graphics & Visual Effects', 'Creative motion edit combining stylized visual effects, synchronized audio beats, and title typography.', ARRAY['After Effects', 'VFX', 'Motion Graphics', 'Visuals']::text[], '', 'projects/video editor/vid2.mp4', true, false, 12)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Cinematic Visual Narrative', 'Cinematic story-driven edit with atmospheric sound design, delicate color grading, and pacing control.', ARRAY['Cinematic', 'Color Grading', 'Storytelling']::text[], '', 'projects/video editor/vid 1.mp4', false, false, 13)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Documentary Feature Cut', 'Documentary-style sequence with ambient soundscapes, archival footage integration, and narrative voiceover.', ARRAY['Documentary', 'Narrative', 'Audio Mastering']::text[], '', 'projects/video editor/vid3.mp4', false, false, 14)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('video', 'Social Media Viral Cut', 'Vertical high-retention video edit optimized for TikTok, Instagram Reels, and YouTube Shorts algorithms.', ARRAY['Shorts', 'Reels', 'Retention Cut']::text[], '', 'projects/video editor/vid5.mp4', false, false, 15)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'City Billboard Campaign', 'Large format outdoor billboard banner designed for highway visibility with bold typography and high-contrast color scheme.', ARRAY['Billboard', 'Outdoor Advertising', 'Print Design']::text[], 'projects/graphic designer/billboards/bil1.jpg', '', true, false, 20)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Fine Dining Restaurant Menu', 'Elegant restaurant menu cards with structured section layouts, appetite appeal, and refined editorial typography.', ARRAY['Menu Card', 'Restaurant', 'Editorial Design']::text[], 'projects/graphic designer/menu-cards/menu1.jpg', '', true, false, 21)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Executive Business Card Suite', 'Minimalist double-sided corporate business card concepts prepared with CMYK print-ready vector specifications.', ARRAY['Business Cards', 'Corporate Identity', 'Stationery']::text[], 'projects/graphic designer/business-cards/bus1.jpg', '', true, false, 22)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Corporate Tri-Fold Brochure', 'Professional 6-panel tri-fold brochure with infographics, company profiles, and service summaries.', ARRAY['Brochure', 'Tri-Fold', 'Corporate Print', 'InDesign']::text[], 'projects/graphic designer/brochures/br1.jpg', '', false, false, 23)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Social Media Promotion Creatives', 'High-converting social media promotional creatives and advertisements crafted for digital feeds.', ARRAY['Social Media', 'Facebook', 'Ad Creative', 'Instagram']::text[], 'projects/graphic designer/facebook-posts/facebook1.jpg', '', false, false, 24)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Event Roll-Up Standee Banners', 'Vertical 33x80 inch roll-up display banners engineered for exhibitions, trade shows, and conferences.', ARRAY['Standee', 'Roll-Up Banner', 'Exhibition', 'Event Branding']::text[], 'projects/graphic designer/standies/sta1.jpg', '', false, false, 25)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Commercial Landmark Billboard', 'Vibrant outdoor hoarding banner optimized for maximum brand recall across urban transit hubs.', ARRAY['Billboard', 'Outdoor', 'Vector']::text[], 'projects/graphic designer/billboards/bil3.jpg', '', false, false, 26)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Retail Launch Billboard Banner', 'Promotional outdoor banner announcing nationwide product launch with vibrant creative assets.', ARRAY['Billboard', 'Retail', 'Launch']::text[], 'projects/graphic designer/billboards/bil5.jpg', '', false, false, 27)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Urban Center Outdoor Display', 'Premium outdoor hoarding concept blending corporate brand aesthetics with vibrant imagery.', ARRAY['Billboard', 'Urban', 'Branding']::text[], 'projects/graphic designer/billboards/bil7.jpg', '', false, false, 28)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Downtown Spectacular Billboard', 'Large-scale illuminated billboard display for city-center commercial plazas.', ARRAY['Billboard', 'Urban', 'Print']::text[], 'projects/graphic designer/billboards/bil10.jpg', '', false, false, 29)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Airport Road Billboard Banner', 'Sleek executive billboard advertisement installed along international airport access roads.', ARRAY['Billboard', 'Executive', 'Outdoor']::text[], 'projects/graphic designer/billboards/bil15.jpg', '', false, false, 30)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Dark Luxury Business Card', 'Dark theme executive business card with premium gold foil accents and tactile texture mockup.', ARRAY['Business Cards', 'Luxury', 'Dark UI']::text[], 'projects/graphic designer/business-cards/bus4.jpg', '', false, false, 31)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Modern Tech Business Card', 'Clean tech startup business card featuring QR code integration and minimalist card architecture.', ARRAY['Business Cards', 'Tech', 'Startup']::text[], 'projects/graphic designer/business-cards/bus5.jpg', '', false, false, 32)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Bistro & Cafe Menu Design', 'Charming modern cafe menu layout highlighting specialty coffees, pastries, and lunch specials.', ARRAY['Menu Card', 'Bistro', 'Typography']::text[], 'projects/graphic designer/menu-cards/menu2.jpg', '', false, false, 33)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Seasonal Sale Creative 5', 'Promotional discount banner with vivid contrast, sale typography, and urgency triggers.', ARRAY['Social Media', 'Sale Banner', 'Digital Ad']::text[], 'projects/graphic designer/facebook-posts/facebook5.jpg', '', false, false, 34)
ON CONFLICT DO NOTHING;

INSERT INTO public.projects (cat, title, description, tags, image_path, video_path, featured, is_sample, sort_order)
VALUES ('design', 'Corporate Announcement Creative 6', 'Official company event and product release graphic with structured brand color themes.', ARRAY['Social Media', 'Branding', 'Corporate']::text[], 'projects/graphic designer/facebook-posts/facebook6.png', '', false, false, 35)
ON CONFLICT DO NOTHING;
