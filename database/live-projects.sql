-- Live Projects Table (Clickable external live preview links)
-- Run this in Supabase Dashboard -> SQL Editor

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

grant select on public.live_projects to anon, authenticated;
grant all on public.live_projects to authenticated, service_role;
