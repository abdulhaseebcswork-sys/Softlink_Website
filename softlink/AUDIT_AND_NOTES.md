# Audit summary and scope notes

## Fixed / implemented
| Priority | Finding | Fix |
|---|---|---|
| Critical | Hero card pushed 130px off-screen (CSS slide-in + GSAP both on `#heroCard`) | Wrapper element: `frontend/index.html`, `agency.css` |
| Critical | `projects.html` / `certificates.html` loaded a missing `script.js` (blank pages) | `projects.html` rebuilt on the site design; certificates page removed |
| Critical | Admin "Manager" was fake security: access code `AbdulHaseeb@786` visible in JS, data only in the browser | Real login (bcrypt hash + JWT), data on the server |
| High | Portfolio/clients/reviews were hard-coded or per-browser (localStorage) | Backend API + admin CRUD |
| High | Contact form could not be tracked, no spam protection | Saved as inquiry with ID (`INQ-...`), honeypot, rate limit, UTM/referrer source; Google Form kept as offline fallback |
| High | Uploads: only png/jpg/webp/gif/mp4/webm accepted, random file names, 80 MB limit, login rate-limited (10/15 min) | `backend/src/upload.js`, `routes/admin.js` |

## Not done on purpose (needs your decision or credentials)
The long agency brief you attached asks for a redesign, ~13 new pages, USA pricing packages, multi-step quote form,
analytics pixels, etc. You asked me not to change the UI and to add only the missing functions, so I did **not** build:
- Service landing pages, Pricing, Industries, FAQ, Privacy/Terms pages and case studies (need your real content and prices).
- Multi-step inquiry form with budget bands, e-mail notifications/confirmations, CRM, booking calendar (need SMTP / CRM / booking provider credentials).
- Meta Pixel, GA4, GTM, Google Ads, LinkedIn tags (need your IDs and a cookie-consent banner).
- `sitemap.xml` and canonical URLs (need the final domain). `robots.txt` is added (hides `/admin/`).
- Missing images from your original zip (`e commerce.png`, `ct1-3.png`, `haseebimg.jpeg`, ...) - upload project images in Admin > Portfolio Projects.

## Known limits
- JSON-file storage is fine for a small agency; move to a database if traffic or data grows.
- Chat updates by polling every 3 s (no websockets); admin gets no e-mail/push when a chat arrives, only the badge inside the panel.
- Single admin account.
