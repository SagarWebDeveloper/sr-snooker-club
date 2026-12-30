# SR SNOOKER CLUB — Website (MERN)

Dark luxury + neon green snooker club website. Public pages (Home, Branches, Owner, Players & Champions, Gallery, Contact) aur ek protected Admin Dashboard (one-time owner setup, profile, branch/player/gallery CRUD, enquiry management).

## Project Structure

```
sr-snooker-club/
├── server/
│   ├── index.js, routes.js, seed.js
│   ├── models/      # Admin, AdminSetupState, AdminRegistrationSession, AdminAuthLog,
│   │                # PasswordResetOtp, Branch, Enquiry, Player, GalleryImage
│   ├── services/    # setup, validation, otp, mailer, sms, devOtp
│   ├── scripts/     # devFlow.js, devCleanup.js, resetSetup.js
│   ├── middleware/  # auth.js (requireAdmin)
│   ├── tests/       # setup.test.js, devFlow.test.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── pages/   # Home, Branches, Owner, Players, Gallery, Contact,
    │   │            # Login, AdminSetup, ForgotPassword, VerifyOtp, ResetPassword, Admin
    │   ├── components/ # OtpInput, DevOtpPanel, PlayerProfileCard, SnookerMotionBackground
    │   ├── data/club.js
    │   ├── api.js
    │   └── styles.css
    └── vite.config.js
```

## Prerequisites

- **Node.js** 18.11+ (LTS 20 recommended) — `node -v`
- **npm** — `npm -v`
- **MongoDB** — local Community Server ya MongoDB Atlas connection string

## Dependencies

**Backend (`server/`)** — `npm install`:

| Package | Kaam |
|---|---|
| express, mongoose | REST API + MongoDB |
| jsonwebtoken, bcryptjs | Admin JWT auth + password hashing |
| helmet, cors, dotenv | Security headers, CORS, `.env` |
| express-rate-limit | API / OTP rate limiting |
| nodemailer | Email OTPs (SMTP) |

**Frontend (`client/`)** — `npm install`: react, react-dom, react-router-dom, framer-motion, vite, @vitejs/plugin-react.

## Setup & Run

### 1. Backend

```bash
cd server
npm install
copy .env.example .env
```

`server/.env` me set karo: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, aur real OTP ke liye `SMTP_*` + `SMS_WEBHOOK_URL` (optional `SMS_WEBHOOK_AUTH`).

Sample branches/players seed karne ke liye (admin **nahi** banta):

```bash
npm run seed
```

Start:

```bash
npm run dev        # auto-restart
# ya
npm start
```

### 2. Frontend (naya terminal)

```bash
cd client
npm install
npm run dev
```

Browser: **http://localhost:5173**

### 3. First-Time Owner Setup (admin create karna)

Admin ab seed/env se nahi banta — one-time setup se banta hai:

1. **http://localhost:5173/admin/login** kholo → **Create Owner Account**.
2. Full name, email, Indian mobile, password (6–12 chars: upper + lower + digit + special, no space) bharo.
3. Email aur Mobile par **dono OTP** ek saath aate hain; dono verify karo → owner Admin create + auto-login → `/admin/dashboard`.
4. Setup phir **permanently close** ho jata hai; admin delete karne se wapas open nahi hota.

#### Dev testing (OTP without SMTP/SMS)

```bash
cd server
npm run dev:flow     # DEV_OTP_PREVIEW=1 + cleanup + server start
```

OTPs setup screen ke **Developer tools** panel me (aur console / `server/.dev-flow.log` me) dikhte hain. Testing ke baad sab personal data hatane ke liye:

```bash
npm run dev:cleanup
```

`dev:flow` / `dev:cleanup` / `resetSetup` **sirf dev DB** par chalao — prod/live/main DB names par refuse karte hain.

## Features

- **Home:** cinematic hero, marquee, animated stats, branches, owner, players, gallery, contact.
- **Branches:** campus cards — address, hours, tables, directions, Call Now, WhatsApp; seeded 3 branches "Existing Branches" me list hain.
- **Owner:** profile avatar/name/tagline/bio/quote admin profile se live; mobile par bhi avatar dikhta hai.
- **Players & Champions:** portraits + stats, uploads se live.
- **Gallery:** admin se photo upload/caption/delete → website par turant.
- **Contact:** owner se dynamic phone/email/address + enquiry form (MongoDB me save).
- **Admin (`/admin/dashboard`):** URL-routed tabs — Overview, Enquiries, Branches, Players & Champions, Gallery, Motion Settings, Profile.
  - **Profile:** prefilled defaults, edit + `Save Profile` (sirf save ke baad changes publish), avatar upload, email locked.
  - **Images:** sab jagah simple **Choose Photo** upload (no URL/link typing), max 1.5 MB.
- **Security:** JWT auth, bcrypt hashing, hashed dual OTPs, rate limiting, Helmet, one-time setup lock, audit logs.

## API Endpoints (prefix `/api`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/auth/setup-status` | No | Setup open/closed |
| POST | `/auth/setup-request-otp` | No | Dual OTP issue |
| POST | `/auth/setup-resend-otp` | Session | Resend OTPs |
| POST | `/auth/setup` | Session | Create owner + JWT |
| POST | `/auth/login` | No | Admin login, JWT |
| GET | `/auth/me` | Admin | Admin profile |
| PUT | `/auth/profile` | Admin | Update profile (email immutable) |
| POST | `/auth/forgot-password` | No | Reset OTP (email/mobile) |
| POST | `/auth/verify-otp` | No | Verify reset OTP |
| POST | `/auth/reset-password` | Token | Set new password |
| GET | `/owner/profile` | No | Public owner info |
| GET | `/branches` | No | Sab branches |
| POST / PUT / DELETE | `/branches` `/branches/:id` | Admin | Branch CRUD |
| GET | `/players` | No | Sab players |
| POST / PUT / DELETE | `/players` `/players/:id` | Admin | Player CRUD |
| GET | `/gallery` | No | Gallery images |
| POST / PUT / DELETE | `/gallery` `/gallery/:id` | Admin | Gallery CRUD |
| POST | `/enquiries` | No | Enquiry submit |
| GET | `/enquiries` | Admin | Sab enquiries |
| PATCH / DELETE | `/enquiries/:id` | Admin | Status / delete |
| GET | `/stats` | Admin | Dashboard counts |
| GET | `/auth/dev-otps` | Dev only | Preview OTPs (`DEV_OTP_PREVIEW=1`) |

Admin APIs ke liye header: `Authorization: Bearer <token>`.

## Important Notes

- Seeded branches (`SR Snooker Club - Branch 1/2/3`) ke address/phone **placeholder** hain — Admin Dashboard > Branches se real details edit karo.
- Real email/mobile OTP ke liye `server/.env` me SMTP + SMS webhook configure karo; SMS webhook ko POST JSON milta hai `{ to, message, otp, minutes, purpose }`.
- Production me `JWT_SECRET` strong rakho aur `.env` git me commit mat karna.
- Purana detailed changelog: `30dec.md`.

## Deployment (short)

- **Database:** MongoDB Atlas cluster + Network Access IP allow + `MONGO_URI`.
- **Backend:** Render/Railway par `server` folder, env vars (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, SMTP/SMS), start `npm start`.
- **Frontend:** `client` me `npm run build`, `dist/` ko Netlify/Vercel; `/api` ko backend URL par proxy karo.

## Troubleshooting

- `MongoDB connection failed` → MongoDB chal raha hai? `MONGO_URI` sahi hai? Atlas DNS issue ho to `DNS_SERVERS=8.8.8.8,1.1.1.1`.
- OTP nahi aa rahe → `devFlow.js` chal raha hai? ya `server/.env` me SMTP/SMS set hain?
- Setup dobara open nahi ho raha → one-time setup permanently close hota hai; dev me `npm run dev:cleanup` chalao.
- `Invalid email or password` → owner setup se banaya gaya account use karo (seed admin nahi hota).
- Frontend par `Request failed` → backend port 5000 par chal raha hai?
