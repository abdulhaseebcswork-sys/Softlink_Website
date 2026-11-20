# SOFTLINK website

```
softlink/
  frontend/   the website (HTML/CSS/JS) + admin panel UI in frontend/admin/
  backend/    Node.js API (Express) + data + uploaded files
```

## Run it locally
1. **Backend**
   ```
   cd backend
   npm install
   cp .env.example .env      # then edit .env (set ADMIN_PASSWORD)
   npm start                 # http://localhost:4000
   ```
   On the very first start it creates the admin account. If `ADMIN_PASSWORD` is empty, a random password is
   printed once in the console. Change it later in **Admin > Settings**.
2. **Frontend** - open `frontend/` with any static server (VS Code Live Server, `npx serve frontend`, ...).
   - Website: `index.html`   - Admin: `admin/login.html` (also linked as "Manager" in the site menu)
   - Quick alternative: set `SERVE_FRONTEND=true` in `backend/.env` and open http://localhost:4000

`frontend/config.js` holds the backend URL (`API`). Change it when you deploy the backend.
If the backend is down, the website still loads using built-in sample data and the contact form falls back to the old Google Form.

## Deploy
- Frontend: any static host (Netlify, GitHub Pages, cPanel...). Backend: any Node host (Render, Railway, VPS...).
- In `backend/.env` set `CORS_ORIGINS=https://your-site.com` (not `*`) and use HTTPS.
- Data lives in `backend/data/db.json` and uploads in `backend/uploads/`. **Back both up.** On hosts with a temporary disk
  (e.g. free Render) attach a persistent disk or the data is lost on redeploy.

## What the admin panel does
Dashboard, Chats (reply to visitors live), Inquiries (contact form leads with ID + source), Portfolio Projects (add / edit /
delete, featured + sample flags, image/video upload), Company Logos ("We worked with these companies"), Client Projects
(status Pending / Confirmed / In progress / Completed / Cancelled, price, payments), Earnings, Reviews (approve / hide / delete), Settings (password).

## Website changes
- "Our portfolio" is now **Work Done**; home shows up to **3 featured projects per team member** (developer, video editor,
  graphic designer). **Show other projects** opens `projects.html` with everything. "View certificates" removed.
- **Customer reviews** section (rating + review, shown after you approve) and a **live chat** button (bottom right).
- Hero card off-screen bug fixed (GSAP vs CSS animation conflict).
