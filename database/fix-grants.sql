-- ====================================================================
-- FIX: Grant SELECT permissions to anon and authenticated roles
-- Run this in Supabase SQL Editor if projects show 42501 error
-- ====================================================================

-- Grant table access to anon (public visitors) and authenticated (admin)
grant usage on schema public to anon, authenticated;

grant select on public.projects to anon, authenticated;
grant select on public.clients to anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant select on public.chat_sessions to anon, authenticated;
grant select on public.chat_messages to anon, authenticated;
grant select on public.inquiries to authenticated;
grant select on public.orders to authenticated;
grant select on public.payments to authenticated;
grant select on public.admins to authenticated;

-- Allow public (anon) to insert chat sessions and messages (for chat widget)
grant insert on public.chat_sessions to anon, authenticated;
grant insert on public.chat_messages to anon, authenticated;
grant update on public.chat_sessions to anon, authenticated;
grant update on public.chat_messages to anon, authenticated;

-- Allow anon to submit inquiries (contact form)
grant insert on public.inquiries to anon, authenticated;

-- Allow anon to submit reviews
grant insert on public.reviews to anon, authenticated;

-- Full access for authenticated (admin operations)
grant all on public.projects to authenticated;
grant all on public.clients to authenticated;
grant all on public.reviews to authenticated;
grant all on public.inquiries to authenticated;
grant all on public.orders to authenticated;
grant all on public.payments to authenticated;
grant all on public.chat_sessions to authenticated;
grant all on public.chat_messages to authenticated;
grant all on public.admins to authenticated;

-- Service role gets full access
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Seed admin user (safe to re-run)
insert into public.admins (user_id)
values ('b05c2f4f-a8f4-4368-8b02-3204e7aa791e')
on conflict (user_id) do nothing;
