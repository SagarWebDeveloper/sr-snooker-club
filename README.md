# SR SNOOKER CLUB — Website (MERN)

Dark luxury + neon green snooker club website. Public pages (Home, Branches, Contact) aur ek protected Admin Dashboard (login, branch CRUD, enquiry management).

## Project Structure

```
sr-snooker-club/
├── server/          # Express + MongoDB API
│   ├── index.js
│   ├── routes.js
│   ├── seed.js
│   ├── models/      # Branch, Enquiry, Admin
│   ├── middleware/  # JWT auth
│   └── .env.example
└── client/          # React + Vite frontend
    ├── src/
    │   ├── pages/   # Home, Branches, Contact, Login, Admin
    │   ├── api.js
    │   └── styles.css
    └── vite.config.js
```

## Prerequisites

- **Node.js** 18.11+ (LTS 20 recommended) — check: `node -v`
- **npm** (Node ke saath aata hai) — check: `npm -v`
- **MongoDB** — koi ek:
  - Local: MongoDB Community Server install karo, ya
  - Cloud: MongoDB Atlas (free) se connection string lo

## Dependencies

**Backend (`server/`)** — `npm install` se automatically install ho jayengi:

| Package | Kaam |
|---|---|
| express | REST API server |
| mongoose | MongoDB models |
| jsonwebtoken | Admin login (JWT) |
| bcryptjs | Password hashing |
| helmet | Security headers |
| express-rate-limit | API rate limiting |
| cors | Frontend–backend CORS |
| dotenv | `.env` file read karna |

**Frontend (`client/`)**:

| Package | Kaam |
|---|---|
| react, react-dom | UI |
| react-router-dom | Pages / routing |
| vite, @vitejs/plugin-react | Dev server aur build (dev only) |

## Setup & Run (step by step)

### 1. Backend setup

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

`server/.env` file kholo aur values bharo:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/sr_snooker_club   # Atlas use karo to yahan Atlas URI
JWT_SECRET=koi_bhi_lamba_random_string_yahan
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe@123
```

Database me admin aur sample branches daalne ke liye:

```bash
npm run seed
```

Server start karo:

```bash
npm run dev      # development (auto-restart)
# ya
npm start        # normal
```

Terminal me `API running on http://localhost:5000` dikhna chahiye.

### 2. Frontend setup (naya terminal)

```bash
cd client
npm install
npm run dev
```

Browser me kholo: **http://localhost:5173**

### 3. Admin login

- URL: **http://localhost:5173/admin/login**
- Email/Password: `server/.env` me jo `ADMIN_EMAIL` aur `ADMIN_PASSWORD` diya tha.

## Features

- **Home:** cinematic hero, marquee, animated stats (count-up)
- **Branches:** branch cards — address, hours, tables, Get Directions, Call Now, WhatsApp
- **Contact:** enquiry form with validation (MongoDB me save hota hai)
- **Admin:** dashboard stats, enquiry list (status change), branch add/edit/delete
- **Security:** JWT auth, bcrypt password hashing, Helmet headers, rate limiting, protected admin APIs

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | No | Admin login, JWT token deta hai |
| GET | `/api/branches` | No | Sab branches |
| POST | `/api/branches` | Admin | Branch add |
| PUT | `/api/branches/:id` | Admin | Branch update |
| DELETE | `/api/branches/:id` | Admin | Branch delete |
| POST | `/api/enquiries` | No | Enquiry submit |
| GET | `/api/enquiries` | Admin | Sab enquiries |
| PATCH | `/api/enquiries/:id` | Admin | Enquiry status (new/read/closed) |
| GET | `/api/stats` | Admin | Dashboard counts |

Admin APIs ke liye header bhejo: `Authorization: Bearer <token>`

## Important Notes

- Branch address, phone, WhatsApp aur coordinates **placeholder** hain. Admin Dashboard > Branches se apni real details daalo.
- Contact page par phone/email bhi placeholder hai — `client/src/pages/Contact.jsx` me change karo.
- Production me `JWT_SECRET` aur `ADMIN_PASSWORD` strong rakho, aur `.env` ko git me commit mat karna.
- Hero background abhi CSS gradient hai. Asli snooker table photo lagane ke liye `client/src/styles.css` me `.hero` ka background `url(...)` se replace karo.

## Deployment (short)

- **Database:** MongoDB Atlas cluster banao, Network Access me IP allow karo, connection string `MONGO_URI` me daalo.
- **Backend:** Render / Railway par `server` folder deploy karo. Environment variables set karo (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`). Start command: `npm start`.
- **Frontend:** `client` folder me `npm run build` chalao, `dist/` ko Netlify / Vercel par deploy karo. Production me `/api` ko backend URL par proxy/rewrite karna hoga (ya `api.js` me full backend URL use karo).

## Troubleshooting

- `MongoDB connection failed` → MongoDB chal raha hai? `MONGO_URI` sahi hai?
- `Invalid email or password` → `npm run seed` chalaya tha? `.env` ke ADMIN values check karo.
- Frontend par `Request failed` → backend (`npm run dev` in server) chal raha hai, port 5000 par?
- `Session expired` → dobara login karo.
