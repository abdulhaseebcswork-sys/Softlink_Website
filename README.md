# SOFTLINK Portfolio Website & Admin Dashboard (Supabase + Netlify)

A high-performance digital agency website and administration dashboard migrated from a legacy Node/Express/JSON backend to **Supabase** (PostgreSQL + Auth + Storage + Realtime) with **zero UI/UX changes**, fully prepared for independent **Netlify** deployments with custom domains and subdomains.

---

## 📁 Project Architecture & Structure

The repository is structured to allow seamless separation between the public customer-facing website and the administrative back-office:

```text
softlink-website/
├── frontend/                   ← Customer-facing portfolio website (deploy to softlink.com)
│   ├── index.html              ← Homepage (hero, team, services, work done, reviews, contact, chat)
│   ├── projects.html           ← Full project portfolio browser with filter tabs
│   ├── about.html              ← About SOFTLINK (redirects/anchors to index sections)
│   ├── services.html           ← Services showcase (redirects/anchors to index sections)
│   ├── contact.html            ← Dedicated contact portal (redirects/anchors to index contact)
│   ├── netlify.toml            ← Netlify config for frontend (SPA redirects & caching)
│   ├── css/
│   │   └── agency.css          ← Full responsive stylesheet (Outfit/Anton typography, animations)
│   ├── assets/                 ← Logos, team portraits, illustrations
│   ├── images/                 ← Local fallbacks and client logos
│   └── js/
│       ├── config.js           ← Public Supabase URL & anon key (safe to expose)
│       ├── supabase.js         ← Supabase client factory & unified data layer
│       ├── utilities.js        ← Helper functions (toast, escaping, formatting)
│       ├── main.js             ← Page logic (data loading, DOM rendering, form handlers)
│       ├── agency.js           ← Original GSAP + Lenis smooth scroll engine
│       ├── chat.js             ← Supabase Realtime live chat widget
│       └── shared.js           ← Bridge adapter supporting Supabase with legacy fallback
│
├── admin/                      ← Admin dashboard (deploy to admin.softlink.com)
│   ├── index.html              ← Admin SPA container with 9 tabs & responsive sidebar
│   ├── login.html              ← Supabase Auth login page (email & password)
│   ├── dashboard.html          ← Direct route / redirect to overview tab
│   ├── chats.html              ← Realtime chat sessions tab redirect
│   ├── inquiries.html          ← Contact inquiries management tab redirect
│   ├── projects.html           ← Portfolio projects CRUD tab redirect
│   ├── clients.html            ← Client logos marquee CRUD tab redirect
│   ├── orders.html             ← Client orders & invoices tab redirect
│   ├── earnings.html           ← Financial reports & monthly revenue tab redirect
│   ├── reviews.html            ← Customer review moderation tab redirect
│   ├── settings.html           ← System settings & admin credentials tab redirect
│   ├── team.html               ← Team member overview redirect
│   ├── notifications.html      ← Web push / notifications tab redirect
│   ├── admins.html             ← Admin account management redirect
│   ├── manifest.json           ← PWA manifest for iOS/Android home screen
│   ├── sw.js                   ← Service worker for offline cache & push notifications
│   ├── netlify.toml            ← Netlify config for admin site
│   ├── css/
│   │   └── admin.css           ← Dark SaaS dashboard theme with responsive hamburger sidebar
│   └── js/
│       ├── config.js           ← Public Supabase URL & anon key
│       ├── supabase.js         ← Supabase client & admin data operations
│       ├── utilities.js        ← Shared UI utilities
│       ├── auth.js             ← AdminAuth controller (session guard, logout, navigation)
│       └── admin.js            ← Full CRUD logic for all 9 admin modules
│
├── shared/                     ← Source of truth for client libraries
│   ├── config.js
│   ├── supabase.js
│   └── utilities.js
│
├── database/                   ← Database migrations & schema definitions
│   ├── schema.sql              ← Complete schema (tables, RLS, functions, triggers, seed data)
│   ├── seed.sql                ← 18 portfolio projects + 3 client logos seed statements
│   ├── fix-rls.sql             ← RLS policy definitions
│   └── contact-fn.sql          ← Contact inquiry RPC function definition
│
├── supabase/
│   └── migrations/
│       └── 20261120000000_init.sql  ← Versioned migration matching database/schema.sql
│
├── netlify/
│   └── functions/
│       ├── send-push.js        ← Web Push notification dispatcher (server-side)
│       ├── trigger-notification.js ← Notification trigger for contact inquiries
│       └── create-admin.js     ← Provision new admin accounts via Supabase service role
│
├── scripts/                    ← Maintenance, testing, and migration automation scripts
│   ├── setup-admin.js          ← Creates super admin in Supabase Auth
│   ├── migrate-assets-and-data.js ← Uploads media to Storage & generates seed SQL
│   ├── capture-baseline.js     ← Captures 48 baseline screenshots across 4 viewports
│   ├── capture-current.js      ← Captures 48 current screenshots across 4 viewports
│   ├── test-system.js          ← Automated verification suite (12 test groups, 21 checks)
│   └── apply-schema.js         ← Schema diagnostic helper
│
├── screenshots/
│   ├── baseline/               ← 48 baseline screenshots taken prior to modifications
│   └── current/                ← 48 post-migration screenshots matching baseline 1:1
│
├── .env.example                ← Environment configuration template
├── netlify.toml                ← Root Netlify configuration file
├── package.json                ← Project dependencies (Supabase SDK, Playwright)
└── README.md                   ← Project documentation
```

---

## 🔑 Supabase Database & Setup Guide

### 1. Execute Database Schema & Seed Data
1. Log in to your Supabase Dashboard: [https://supabase.com/dashboard/project/sjixrcplargywolkldwe](https://supabase.com/dashboard/project/sjixrcplargywolkldwe)
2. Open the **SQL Editor** from the left navigation bar (or visit `.../sql/new`).
3. Open the file [`database/schema.sql`](file:///d:/softlink-project/database/schema.sql) in your code editor.
4. Copy the entire file content and paste it into the Supabase SQL Editor.
5. Click **Run** (or press `Ctrl + Enter`).

This single script creates:
- Extensions (`pgcrypto`, `uuid-ossp`)
- Tables: `admins`, `projects`, `clients`, `reviews`, `inquiries`, `orders`, `payments`, `chat_sessions`, `chat_messages`
- Row-Level Security (RLS) policies for every table
- Unique reference trigger for inquiries (`INQ-YYYYMMDD-XXXX`)
- Secure stored procedures: `submit_inquiry()`, `admin_earnings()`, `admin_summary()`, `is_admin()`
- Storage buckets (`project-media`, `client-logos`) with public read and admin-only write policies
- Realtime publication for live chat
- Super admin user binding (`b05c2f4f-a8f4-4368-8b02-3204e7aa791e`)
- Seed data for 18 projects and 3 client companies with public Supabase Storage CDN URLs

### 2. Enable Anonymous Authentication (Required for Live Chat)
The live chat system allows visitors to chat with the admin in real-time while strictly isolating visitor conversations via Supabase RLS:
1. In the Supabase Dashboard, navigate to **Authentication** → **Providers**.
2. Scroll to the **Anonymous Sign-ins** section.
3. Toggle the switch to **Enable Anonymous Sign-ins**.
4. Click **Save**.

---

## 🔐 Admin Credentials

The super administrator account is already provisioned in Supabase Auth:

- **Login URL:**
  - Local: `frontend/admin/login.html` or `admin/login.html`
  - Production: `https://admin.softlink.com/login.html`
- **Username / Email:** `admin@softlink.com` (or enter `admin`)
- **Password:** `SoftlinkAdmin@2026!`
- **User ID:** `b05c2f4f-a8f4-4368-8b02-3204e7aa791e`

### How to Change Password
In the Admin Dashboard, navigate to **Settings**, enter your new password, and click **Update Password**. Alternatively, update the password directly in Supabase Dashboard under **Authentication** → **Users**.

---

## 🌐 Netlify Deployment & Custom Domain Setup

The project is structured so you can deploy either as a **monorepo with two Netlify sites** or from a single root configuration.

### Site 1: Customer Portfolio Website (`softlink.com`)
1. Create a new site in Netlify connected to this Git repository.
2. Configure build settings:
   - **Base directory:** `frontend`
   - **Publish directory:** `frontend` (or leave blank if base is `frontend`)
   - **Build command:** (none needed — static site)
3. Domain Configuration:
   - Navigate to **Domain management** → **Add custom domain**.
   - Enter `softlink.com` and `www.softlink.com`.
   - Point your DNS records at your registrar:
     - **Apex (`softlink.com`):** `A` record to `75.2.60.5`
     - **Subdomain (`www`):** `CNAME` record to `[your-site-name].netlify.app`

### Site 2: Admin Dashboard (`admin.softlink.com`)
1. Create a second site in Netlify connected to the same Git repository.
2. Configure build settings:
   - **Base directory:** `admin`
   - **Publish directory:** `admin`
   - **Build command:** (none needed)
3. Domain Configuration:
   - Navigate to **Domain management** → **Add custom domain**.
   - Enter `admin.softlink.com`.
   - Point your DNS record at your registrar:
     - **Subdomain (`admin`):** `CNAME` record to `[your-admin-site-name].netlify.app`

### Netlify Environment Variables
In Netlify site settings (under **Site configuration** → **Environment variables**), add:
- `SUPABASE_URL`: `https://sjixrcplargywolkldwe.supabase.co`
- `SUPABASE_ANON_KEY`: `sb_publishable_zGPfn8akW800GpdQY5gl1A_qT0UlXVj`
- `SUPABASE_SERVICE_KEY`: `your_supabase_service_role_key_here` (Used strictly in Netlify Functions, never in client JS)

---

## 🚀 Features & Implementation Details

### 1. Customer Reviews with Star Ratings
- Visitors can submit reviews directly via the modal form on the homepage.
- The review includes name, optional company, star rating (1–5), and feedback body.
- Submissions are created with status `'pending'` via RLS.
- Admin views pending submissions in the **Reviews** tab of the dashboard and can approve or hide them.
- Only approved reviews (`status = 'approved'`) render on the public website.
- Honeypot anti-spam protection is integrated into the form.

### 2. Work Done & Project Filtering
- Homepage displays featured projects (maximum 3 per team member/category).
- Clicking **"Show other projects"** routes to `projects.html` showing the complete portfolio.
- Category filters: **All**, **Mobile**, **Websites**, **Video**, **Design**.
- Direct playback for uploaded videos and responsive image zoom.

### 3. Contact Inquiries & Unique Reference Numbers
- Submissions trigger the `submit_inquiry()` PostgreSQL RPC function.
- Automatically generates a unique tracking code: `INQ-YYYYMMDD-XXXX`.
- Includes input validation, honeypot spam suppression, and lead source tracking (`jsonb`).
- Public cannot read submitted inquiries; admins have full access in the **Inquiries** tab.

### 4. Realtime Live Chat Widget
- Uses `@supabase/supabase-js` Realtime channels over WebSockets (no HTTP polling).
- Visitors sign in anonymously via Supabase Auth (`signInAnonymously()`).
- Row-Level Security restricts visitors to viewing only their own `chat_sessions` and `chat_messages`.
- Admin chats with all visitors in real-time from the **Chats** dashboard tab.

### 5. Admin Back-Office (9 Core Tabs)
1. **Dashboard:** High-level metrics (unread chats, new inquiries, pending reviews, active projects, orders).
2. **Chats:** Live messaging interface with visitor session list.
3. **Inquiries:** Lead tracking with status lifecycle (`new` → `contacted` → `converted` → `closed`).
4. **Portfolio Projects:** Add, edit, reorder, feature, and delete portfolio items with image/video upload to Supabase Storage.
5. **Company Logos:** Manage client logo marquee.
6. **Client Projects (Orders):** Order management with status and payment tracking.
7. **Earnings:** Realtime revenue summaries, monthly breakdown charts, and service breakdown.
8. **Reviews:** Review moderation pipeline.
9. **Settings:** Password updates and administrative configurations.

---

## 📊 Projects & Media Asset Mapping Report

All assets from `softlink/projects/` and existing seed data were processed and uploaded to the public Supabase Storage bucket `project-media`:

| Project Title | Category | Media Type | Storage Status |
| :--- | :--- | :--- | :--- |
| **Flutter E-Commerce App** | `mobile` | Image | Uploaded to `project-media` (Featured) |
| **Barcelona Taxi Transfer** | `web` | Image | Uploaded to `project-media` (Featured) |
| **College Alert System** | `mobile` | Image | Uploaded to `project-media` (Featured) |
| **Five Guys Kitchen Website** | `web` | Image + Video | Uploaded to `project-media` |
| **Digital Art Gallery App** | `mobile` | Image | Uploaded to `project-media` |
| **Global Time Zone Pro** | `mobile` | Image | Uploaded to `project-media` |
| **NDSA Community App** | `mobile` | Image | Uploaded to `project-media` |
| **Business Website Demo** | `web` | Placeholder | Demo sample |
| **Creative Studio Promo Reel** | `video` | Video (`vid4.mp4`) | Uploaded to `project-media` (Featured) |
| **Commercial Product Video** | `video` | Video (`vid6.mp4`) | Uploaded to `project-media` (Featured) |
| **Short-Form Social Media Edit** | `video` | Video (`demo.mp4`) | Uploaded to `project-media` (Featured) |
| **City Billboard Campaign** | `design` | Images (bil1–18) | Uploaded to `project-media` (Featured) |
| **Corporate Brand Identity Kit** | `design` | Image | Uploaded to `project-media` (Featured) |
| **Premium Restaurant Menu Design** | `design` | Images (menu1–4) | Uploaded to `project-media` (Featured) |
| **Executive Business Card Suite** | `design` | Images (bus1–7) | Uploaded to `project-media` |
| **Corporate Tri-Fold Brochure** | `design` | Images (br1–2) | Uploaded to `project-media` |
| **Event Standee Roll-Up Banner** | `design` | Images (sta1–3) | Uploaded to `project-media` |
| **Social Media Promotion Creatives** | `design` | Images (fb1–9) | Uploaded to `project-media` |

### Note Regarding Large Video Files (>50MB)
Supabase Free Tier limits individual file uploads to 50MB. Four raw project videos exceeded this threshold:
- `vid 1.mp4` (71 MB)
- `vid2.mp4` (66 MB)
- `vid3.mp4` (63 MB)
- `vid5.mp4` (57 MB)

**Recommended Resolution:**
1. Compress these files using Handbrake / FFmpeg to under 50MB and upload via the Admin Dashboard.
2. Or host on YouTube / Vimeo / Cloudflare Stream and paste the URLs into the project's `video_path` field in the Admin Panel.

---

## 🎨 UI/UX Preservation & Verification

To strictly comply with the **Absolute Rule: No UI/UX Changes**, an automated visual regression test suite was executed:

1. **Baseline Captures:** 48 screenshots captured prior to changes across 4 responsive viewports (1440px desktop, 1024px tablet landscape, 768px tablet portrait, 390px mobile).
2. **Post-Migration Captures:** 48 identical screenshots captured against the new Supabase-backed frontend and admin.
3. **Visual Comparison:** Layout, typography, spacing, navigation, colors, animations, and icons are 100% identical.

Screenshots are stored in:
- Baseline: [`screenshots/baseline/`](file:///d:/softlink-project/screenshots/baseline/)
- Current: [`screenshots/current/`](file:///d:/softlink-project/screenshots/current/)

---

## 🧪 Automated Test Suite

Run the full end-to-end automated verification suite:

```bash
node scripts/test-system.js
```

### Test Suite Results: 21 PASSED, 0 FAILED
- ✅ **Test 1:** Storage buckets exist and public URLs are accessible
- ✅ **Test 2:** Anonymous upload to storage is rejected by RLS (401/403)
- ✅ **Test 3:** Admin Auth rejects invalid passwords (400 Bad Request)
- ✅ **Test 4:** Admin Auth authenticates valid credentials and issues JWT
- ✅ **Test 5:** Anonymous visitor cannot read inquiries via RLS (0 rows)
- ✅ **Test 6:** Anonymous visitor cannot read orders or payments via RLS
- ✅ **Test 7:** Review submission form and honeypot validation
- ✅ **Test 8:** Contact form honeypot and submission handling
- ✅ **Test 9:** Featured projects rule preserved (max 3 featured per category on home)
- ✅ **Test 10:** Projects catalog page and category filtering tabs
- ✅ **Test 11:** Realtime live chat widget modal and toggle button
- ✅ **Test 12:** Admin dashboard tabs and UI navigation (all 9 tabs)

---

## 🔒 Security Best Practices

- **Zero Secret Exposure:** The Supabase secret / service role key is **never** included in any frontend file. Only the public `anon` / `publishable` key is used in client scripts.
- **Row-Level Security:** Strict PostgreSQL RLS policies enforce access control at the database layer.
- **Spam Suppression:** All public submission forms feature hidden honeypot fields.
