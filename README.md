# SR Snooker Club — Website Handoff / README

MERN website for **SR Snooker Club** (React + Vite frontend, Express + MongoDB API, deployed on Netlify as SPA + serverless function).

This README is written for team/senior review so the live site, admin flow, local setup, and deployment can be understood quickly.

## Live Links

- **Website:** https://srsnooker.netlify.app
- **Admin login:** https://srsnooker.netlify.app/admin/login
- **Netlify project:** https://app.netlify.com/projects/srsnooker

> `/login` also redirects to `/admin/login` in the app.

## Quick Walkthrough (for review)

### Public pages
- `/` — Home (hero video, booking CTAs, stats, features, branches, owner, players, gallery, contact)
- `/branches` — Branch cards (photo, address, hours, tables, map, directions/call/WhatsApp)
- `/owner` — Owner profile (managed from Admin Profile)
- `/players_champions` — Players & Champions cards
- `/gallery` — Club gallery
- `/contact` — Contact/booking enquiry form

### Admin flow
1. Open `/admin/login`.
2. Enter the **secret access key** (set by developer/owner in DB/env).
3. Login with owner email + password.
4. Dashboard tabs: **Overview, Enquiries, Branches, Players & Champions, Gallery, Motion Settings, Profile**.

### Important behavior
- **No public admin signup:** create-account/setup flow is removed from the app.
- **Secret access key gate:** `/admin/login` requires a key before credentials are accepted.
- **Owner account is created by developer script (DB):** `node server/scripts/createOwner.js ...`
- **No seeded admin:** `npm run seed` only seeds sample branches/players.
- **Profile publish model:** edits in Admin Profile appear on site only after **Save Profile**.
- **Enquiry flow:** Contact form saves to MongoDB; admin can view/update status (`new/read/closed`) in dashboard.
- **Motion background:** visible by default; can be toggled in Admin > Motion Settings. It also respects device “Reduce motion”.

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Framer Motion
- **Backend:** Node.js, Express, Mongoose, JWT, bcryptjs
- **DB:** MongoDB
- **Deploy:** Netlify (static frontend + Netlify Function for API)
- **Security/ops:** Helmet, CORS, rate limiting, hashed OTPs, audit logs

## Project Structure

```text
sr-snooker-club/
  client/                     # React + Vite app
    public/                   # favicon, robots.txt, sitemap.xml, bg_video.mp4
    src/
      pages/                  # Public + admin/auth pages
      components/             # Motion background, player cards, OTP/dev UI
      data/club.js            # Static fallback content/config
      api.js                  # Frontend API helper (/api)
      App.jsx                 # Routes/layout
      styles.css
  server/                     # Express API
    index.js                  # App bootstrap, middleware, Mongo connect
    routes.js                 # API routes
    seed.js                   # Seeds sample branches/players (no admin)
    models/                   # Admin/Branch/Enquiry/Player/Gallery/OTP models
    services/                 # adminGate, validation, otp, mailer, sms, devOtp
    middleware/auth.js        # JWT admin auth
    scripts/                  # createOwner, setAdminAccessKey, dev helpers
      netlify/functions/api.js    # Serverless API wrapper
  netlify.toml                # Netlify build/publish/redirects
```

## Local Setup

### Prerequisites
- Node.js 18.11+ (LTS 20 recommended)
- npm
- MongoDB (local or Atlas)

### 1) Backend

```bash
cd server
npm install
copy .env.example .env
```

Create/update `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/snooker
JWT_SECRET=replace-with-a-strong-secret
CLIENT_URL=http://localhost:5173

# Optional: real OTP delivery (forgot password)
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

SMS_WEBHOOK_URL=
SMS_WEBHOOK_AUTH=
```

Optional sample data (branches/players only):

```bash
npm run seed
```

Run backend:

```bash
npm run dev
# or
npm start
```

API runs on `http://localhost:5000`.

### 2) Frontend

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/api` to `http://localhost:5000` (see `client/vite.config.js`).

## Admin / OTP Notes

### Real OTP (production/staging)
Configure SMTP and SMS webhook env vars. SMS webhook receives POST JSON:

```json
{ "to": "...", "message": "...", "otp": "123456", "minutes": 5, "purpose": "..." }
```

### Dev OTP (local testing, no real SMS/SMTP)
From `server/`:

```bash
npm run dev:flow
```

This sets `DEV_OTP_PREVIEW=1`, cleans dev auth/setup data, and starts server. OTPs are visible in setup dev-tools panel / logs.

Cleanup dev auth/setup data:

```bash
npm run dev:cleanup
```

**Safety:** `dev:flow`, `dev:cleanup`, and reset scripts refuse DB names containing `prod`, `live`, or `main`.

## Content Management (where to update)

Use Admin Dashboard after login:
- **Profile:** owner name/avatar/tagline/bio/quote/contact/address/shop details
- **Branches:** add/edit/delete branch details, image, tables, map coords, WhatsApp/phone
- **Players & Champions:** add/edit/delete profiles/stats/photos
- **Gallery:** upload/delete/caption images
- **Enquiries:** review status and delete
- **Motion Settings:** enable/disable background motion

Static fallback content (used when DB content is empty / as defaults) is in:
- `client/src/data/club.js`

## API Overview (prefix `/api`)

### Auth / owner
- GET /auth/admin-gate/status
- POST /auth/admin-gate/verify (body: { accessKey })
- POST /auth/login (requires verified gate session header)
- GET /auth/me (admin)
- PUT /auth/profile (admin)
- POST /auth/forgot-password (requires gate session)
- POST /auth/verify-otp (requires gate session)
- POST /auth/reset-password (requires gate session)
- GET /owner/profile (public)

### Content
- `GET/POST/PUT/DELETE /branches` (`GET` public)
- `GET/POST/PUT/DELETE /players` (`GET` public)
- `GET/POST/PUT/DELETE /gallery` (`GET` public)

### Enquiries / dashboard
- `POST /enquiries` (public submit)
- `GET/PATCH/DELETE /enquiries/:id` (admin; list via `GET /enquiries`)
- `GET /stats` (admin)

Admin-protected routes require:

```http
Authorization: Bearer <jwt_token>
```

## Deployment (Netlify)

Configured in `netlify.toml`:
- **Build command:** `npm --prefix client run build`
- **Publish dir:** `client/dist`
- **Functions dir:** `netlify/functions`
- **Redirects:** `/api/*` -> `/.netlify/functions/api/:splat`, SPA fallback `/*` -> `/index.html`

### Netlify environment variables (minimum)
- `MONGO_URI`
- `JWT_SECRET`
- `CLIENT_URL` (e.g. `https://srsnooker.netlify.app`)

Add SMTP/SMS vars for real OTP delivery.

### Manual deploy (CLI)

```bash
cd client
npm run build
cd ..
netlify deploy --prod --dir=client/dist --functions=netlify/functions
```

## QA / Review Checklist

- Public pages load on desktop and mobile
- Contact form submits successfully and enquiry appears in Admin
- Admin login works (`/admin/login`)
- Branch/player/gallery/profile CRUD works
- Mobile nav opens/closes correctly
- Motion visible on mobile (Motion ON, device Reduce Motion OFF)
- `/api/*` calls work on deployed site
- Images/captions/content are real (replace placeholders before final handoff)

## Troubleshooting

- **Animation not visible on mobile:** Admin > Motion Settings ON, device “Reduce motion/Remove animations” OFF, then hard refresh/clear site data.
- **`/login` not found:** use `/admin/login`.
- **Admin login blocked:** enter the secret access key first (set via 
ode server/scripts/setAdminAccessKey.js).
- **OTP not received:** configure SMTP/SMS env vars; for local dev use 
pm run dev:flow.
- **MongoDB connection failed:** check `MONGO_URI`, Atlas IP allowlist/network, and credentials.
- **Admin API returns 401/403:** token expired/invalid; login again.
- **Frontend API errors locally:** ensure backend is running on port `5000`.

## Notes for Final Production Handoff

- Replace placeholder branch/contact details with real business info.
- Configure real SMTP/SMS for OTP delivery.
- Set a strong `JWT_SECRET` in production.
- Consider moving image storage from base64-in-Mongo to cloud storage (Cloudinary/S3/Netlify Blobs) for scale.
- Do not commit `.env` or local log/temp files.


