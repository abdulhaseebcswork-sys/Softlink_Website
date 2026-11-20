-- ==================================================================
-- STEP 2: Run this in Supabase SQL Editor
-- (Tables already exist - this fixes permissions + seeds data)
-- ==================================================================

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

-- ============================================================
-- SEED DATA (safe to re-run - uses ON CONFLICT DO NOTHING)
-- ============================================================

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
