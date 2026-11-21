-- ====================================================================
-- SOFTLINK DATABASE MIGRATION: Chat Auth, Project Sliders & Search
-- Safe, idempotent migration supporting:
-- 1. Customer Profiles, Auth & Private Chat Isolation
-- 2. Multiple Images per Project (images text[] + project_images table)
-- 3. Search indexing for Portfolio Projects
-- ====================================================================

-- 1. CUSTOMER PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "Profiles viewable by owner or admin" on public.profiles;
create policy "Profiles viewable by owner or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles insertable by owner or admin" on public.profiles;
create policy "Profiles insertable by owner or admin" on public.profiles
  for insert with check (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles updatable by owner or admin" on public.profiles;
create policy "Profiles updatable by owner or admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

grant select, insert, update on public.profiles to anon, authenticated;
grant all on public.profiles to service_role;

-- Automatic profile sync trigger from auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    'customer'
  )
  on conflict (id) do update set
    full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
    email = case when excluded.email <> '' then excluded.email else public.profiles.email end,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any existing auth users
insert into public.profiles (id, full_name, email, role)
select 
  u.id, 
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  coalesce(u.email, ''),
  case when exists (select 1 from public.admins a where a.user_id = u.id) then 'admin' else 'customer' end
from auth.users u
on conflict (id) do nothing;


-- 2. CHAT SESSIONS & MESSAGES (STRICT ISOLATION & INDEXES)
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

create index if not exists idx_chat_sessions_visitor on public.chat_sessions(visitor_id);
create index if not exists idx_chat_sessions_last_msg on public.chat_sessions(last_message_at desc);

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

create index if not exists idx_chat_messages_session on public.chat_messages(session_id, created_at asc);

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

grant insert, select, update on public.chat_sessions to anon, authenticated;
grant insert, select, update on public.chat_messages to anon, authenticated;
grant all on public.chat_sessions to service_role;
grant all on public.chat_messages to service_role;

-- Realtime publication for chat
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


-- 3. PORTFOLIO PROJECTS MULTI-IMAGE & SEARCH SUPPORT
alter table public.projects add column if not exists images text[] default '{}';

create index if not exists idx_projects_title_lower on public.projects (lower(title));
create index if not exists idx_projects_cat on public.projects(cat);

-- Relational table for individual project images
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_path text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.project_images enable row level security;

create index if not exists idx_project_images_project on public.project_images(project_id, sort_order asc);

drop policy if exists "Public read project images" on public.project_images;
create policy "Public read project images" on public.project_images
  for select using (true);

drop policy if exists "Admin all project images" on public.project_images;
create policy "Admin all project images" on public.project_images
  for all using (public.is_admin());

grant select on public.project_images to anon, authenticated;
grant all on public.project_images to authenticated, service_role;


-- 4. POPULATE MULTI-IMAGE ARRAYS FOR EXISTING PROJECTS
-- Updates images text[] and populates public.project_images

-- Barcelona Taxi Transfer (3 images)
update public.projects
set images = array[
  'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
  'projects/app developer & web developer/Barcelona taxi transfer 2.png',
  'projects/app developer & web developer/Barcelona Taxi Transfer 3.png'
]
where title ilike '%Barcelona Taxi Transfer%';

-- College Alert System (2 images)
update public.projects
set images = array[
  'projects/app developer & web developer/collage alert app.jpeg',
  'projects/app developer & web developer/collage alert app 2.jpeg'
]
where title ilike '%College Alert%';

-- Five Guys Kitchen Website (3 images)
update public.projects
set images = array[
  'projects/app developer & web developer/five guys 1.jpeg',
  'projects/app developer & web developer/five guys 2.jpeg',
  'projects/app developer & web developer/five guys 3.jpeg'
]
where title ilike '%Five Guys%';

-- Digital Art Gallery App (2 images)
update public.projects
set images = array[
  'projects/app developer & web developer/art gallery 1.jpeg',
  'projects/app developer & web developer/art gallery 2.jpeg'
]
where title ilike '%Art Gallery%';

-- Global Time Zone Pro (2 images)
update public.projects
set images = array[
  'projects/app developer & web developer/time zone 1.jpeg',
  'projects/app developer & web developer/time zone 2.jpeg'
]
where title ilike '%Time Zone%';

-- City Billboard Campaign (16 images)
update public.projects
set images = array[
  'projects/graphic designer/billboards/bil1.jpg',
  'projects/graphic designer/billboards/bil2.jpg',
  'projects/graphic designer/billboards/bil3.jpg',
  'projects/graphic designer/billboards/bil4.jpg',
  'projects/graphic designer/billboards/bil5.jpg',
  'projects/graphic designer/billboards/bil6.jpg',
  'projects/graphic designer/billboards/bil7.jpg',
  'projects/graphic designer/billboards/bil8.jpg',
  'projects/graphic designer/billboards/bil9.jpg',
  'projects/graphic designer/billboards/bil10.jpg',
  'projects/graphic designer/billboards/bil12.jpg',
  'projects/graphic designer/billboards/bil14.jpg',
  'projects/graphic designer/billboards/bil15.jpg',
  'projects/graphic designer/billboards/bil16.jpg',
  'projects/graphic designer/billboards/bil17.jpg',
  'projects/graphic designer/billboards/bil18.jpg'
]
where title ilike '%City Billboard%';

-- Fine Dining Restaurant Menu (4 images)
update public.projects
set images = array[
  'projects/graphic designer/menu-cards/menu1.jpg',
  'projects/graphic designer/menu-cards/menu2.jpg',
  'projects/graphic designer/menu-cards/menu3.jpg',
  'projects/graphic designer/menu-cards/menu4.jpg'
]
where title ilike '%Menu%' or title ilike '%Dining%';

-- Executive Business Card Suite (7 images)
update public.projects
set images = array[
  'projects/graphic designer/business-cards/bus1.jpg',
  'projects/graphic designer/business-cards/bus2.jpg',
  'projects/graphic designer/business-cards/bus3.jpg',
  'projects/graphic designer/business-cards/bus4.jpg',
  'projects/graphic designer/business-cards/bus5.jpg',
  'projects/graphic designer/business-cards/bus6.jpg',
  'projects/graphic designer/business-cards/bus7.jpg'
]
where title ilike '%Business Card%';

-- Corporate Tri-Fold Brochure (2 images)
update public.projects
set images = array[
  'projects/graphic designer/brochures/br1.jpg',
  'projects/graphic designer/brochures/br2.jpg'
]
where title ilike '%Brochure%';

-- Social Media Promotion Creatives (8 images)
update public.projects
set images = array[
  'projects/graphic designer/facebook-posts/facebook1.jpg',
  'projects/graphic designer/facebook-posts/facebook2.jpg',
  'projects/graphic designer/facebook-posts/facebook4.jpg',
  'projects/graphic designer/facebook-posts/facebook5.jpg',
  'projects/graphic designer/facebook-posts/facebook6.png',
  'projects/graphic designer/facebook-posts/facebook7.jpg',
  'projects/graphic designer/facebook-posts/facebook8.jpg',
  'projects/graphic designer/facebook-posts/facebook9.jpg'
]
where title ilike '%Social Media%';

-- Event Roll-Up Standee Banners (3 images)
update public.projects
set images = array[
  'projects/graphic designer/standies/sta1.jpg',
  'projects/graphic designer/standies/sta2.jpg',
  'projects/graphic designer/standies/sta3.jpg'
]
where title ilike '%Standee%';

-- Sync project_images relational table from projects.images array
insert into public.project_images (project_id, image_path, sort_order)
select p.id, unnest(p.images) as img, 0
from public.projects p
where p.images is not null and array_length(p.images, 1) > 0
on conflict do nothing;
