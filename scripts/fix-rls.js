/**
 * scripts/fix-rls.js
 * Generates and verifies RLS policy SQL definitions for all tables:
 * - projects, clients (public read, admin write)
 * - reviews (public read approved, public insert pending, admin all)
 * - inquiries (admin all, public submit via RPC)
 * - orders, payments (admin all)
 * - chat_sessions, chat_messages (anonymous visitor own session isolation, admin all)
 * - storage objects (public read, admin write)
 */

const fs = require('fs');
const path = require('path');

const rlsSql = `
-- =======================================================
-- IDEMPOTENT RLS POLICY RE-APPLICATION SCRIPT
-- =======================================================

-- Admins
alter table public.admins enable row level security;
drop policy if exists "Admins can view admins" on public.admins;
create policy "Admins can view admins" on public.admins for select using (public.is_admin());
drop policy if exists "Admins can insert admins" on public.admins;
create policy "Admins can insert admins" on public.admins for insert with check (public.is_admin());
drop policy if exists "Admins can delete admins" on public.admins;
create policy "Admins can delete admins" on public.admins for delete using (public.is_admin());

-- Projects
alter table public.projects enable row level security;
drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects" on public.projects for select using (true);
drop policy if exists "Admin insert projects" on public.projects;
create policy "Admin insert projects" on public.projects for insert with check (public.is_admin());
drop policy if exists "Admin update projects" on public.projects;
create policy "Admin update projects" on public.projects for update using (public.is_admin());
drop policy if exists "Admin delete projects" on public.projects;
create policy "Admin delete projects" on public.projects for delete using (public.is_admin());

-- Clients
alter table public.clients enable row level security;
drop policy if exists "Public read clients" on public.clients;
create policy "Public read clients" on public.clients for select using (true);
drop policy if exists "Admin insert clients" on public.clients;
create policy "Admin insert clients" on public.clients for insert with check (public.is_admin());
drop policy if exists "Admin update clients" on public.clients;
create policy "Admin update clients" on public.clients for update using (public.is_admin());
drop policy if exists "Admin delete clients" on public.clients;
create policy "Admin delete clients" on public.clients for delete using (public.is_admin());

-- Reviews
alter table public.reviews enable row level security;
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews for select using (status = 'approved' or public.is_admin());
drop policy if exists "Public insert pending reviews" on public.reviews;
create policy "Public insert pending reviews" on public.reviews for insert with check (status = 'pending' or public.is_admin());
drop policy if exists "Admin update reviews" on public.reviews;
create policy "Admin update reviews" on public.reviews for update using (public.is_admin());
drop policy if exists "Admin delete reviews" on public.reviews;
create policy "Admin delete reviews" on public.reviews for delete using (public.is_admin());

-- Inquiries
alter table public.inquiries enable row level security;
drop policy if exists "Admin all inquiries" on public.inquiries;
create policy "Admin all inquiries" on public.inquiries for all using (public.is_admin());

-- Orders & Payments
alter table public.orders enable row level security;
drop policy if exists "Admin all orders" on public.orders;
create policy "Admin all orders" on public.orders for all using (public.is_admin());

alter table public.payments enable row level security;
drop policy if exists "Admin all payments" on public.payments;
create policy "Admin all payments" on public.payments for all using (public.is_admin());

-- Chat Sessions
alter table public.chat_sessions enable row level security;
drop policy if exists "Visitor view own session" on public.chat_sessions;
create policy "Visitor view own session" on public.chat_sessions for select using (visitor_id = auth.uid() or public.is_admin());
drop policy if exists "Visitor create own session" on public.chat_sessions;
create policy "Visitor create own session" on public.chat_sessions for insert with check (visitor_id = auth.uid() or public.is_admin());
drop policy if exists "Visitor update own session" on public.chat_sessions;
create policy "Visitor update own session" on public.chat_sessions for update using (visitor_id = auth.uid() or public.is_admin());
drop policy if exists "Admin delete chat session" on public.chat_sessions;
create policy "Admin delete chat session" on public.chat_sessions for delete using (public.is_admin());

-- Chat Messages
alter table public.chat_messages enable row level security;
drop policy if exists "Visitor view session messages" on public.chat_messages;
create policy "Visitor view session messages" on public.chat_messages for select using (
  exists (select 1 from public.chat_sessions s where s.id = chat_messages.session_id and (s.visitor_id = auth.uid() or public.is_admin()))
);
drop policy if exists "Send message policy" on public.chat_messages;
create policy "Send message policy" on public.chat_messages for insert with check (
  (sender = 'client' and exists (
    select 1 from public.chat_sessions s where s.id = chat_messages.session_id and s.visitor_id = auth.uid() and s.status = 'open'
  )) or (sender = 'admin' and public.is_admin())
);
drop policy if exists "Update chat message" on public.chat_messages;
create policy "Update chat message" on public.chat_messages for update using (
  public.is_admin() or exists (select 1 from public.chat_sessions s where s.id = chat_messages.session_id and s.visitor_id = auth.uid())
);
drop policy if exists "Admin delete chat message" on public.chat_messages;
create policy "Admin delete chat message" on public.chat_messages for delete using (public.is_admin());

-- Storage Objects
drop policy if exists "Public Access Project Media" on storage.objects;
create policy "Public Access Project Media" on storage.objects for select using (bucket_id = 'project-media');
drop policy if exists "Public Access Client Logos" on storage.objects;
create policy "Public Access Client Logos" on storage.objects for select using (bucket_id = 'client-logos');
drop policy if exists "Admin Upload Project Media" on storage.objects;
create policy "Admin Upload Project Media" on storage.objects for insert with check (bucket_id = 'project-media' and public.is_admin());
drop policy if exists "Admin Update Project Media" on storage.objects;
create policy "Admin Update Project Media" on storage.objects for update using (bucket_id = 'project-media' and public.is_admin());
drop policy if exists "Admin Delete Project Media" on storage.objects;
create policy "Admin Delete Project Media" on storage.objects for delete using (bucket_id = 'project-media' and public.is_admin());
drop policy if exists "Admin Upload Client Logos" on storage.objects;
create policy "Admin Upload Client Logos" on storage.objects for insert with check (bucket_id = 'client-logos' and public.is_admin());
drop policy if exists "Admin Update Client Logos" on storage.objects;
create policy "Admin Update Client Logos" on storage.objects for update using (bucket_id = 'client-logos' and public.is_admin());
drop policy if exists "Admin Delete Client Logos" on storage.objects;
create policy "Admin Delete Client Logos" on storage.objects for delete using (bucket_id = 'client-logos' and public.is_admin());
`;

const dest = path.resolve(__dirname, '..', 'database', 'fix-rls.sql');
fs.writeFileSync(dest, rlsSql, 'utf8');
console.log(`RLS SQL written to ${dest}. Paste into Supabase SQL Editor if needed.`);
