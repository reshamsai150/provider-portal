# Service Provider Onboarding Portal

A MERN app where service providers (plumbers, electricians, cleaners…) register, build a profile, upload verification documents and submit for review. Admins review each application, approve or reject with remarks, and track onboarding stats.

## Features

**Provider**: register/login · profile (bio, experience, up to 5 categories, skills, service location and radius) · profile photo · typed document uploads (ID proof required) · checklist and live application status · edit until approved · resubmit after rejection (reviewer remarks shown).

**Admin**: login · dashboard stats (by status, new this week, top approved categories) · provider list with search (name/email/phone/city), status and category filters, server-side pagination · provider detail with document preview · approve / reject with required remarks.

**Technical**: JWT auth · role-based access (`provider`, `admin`) on API and protected routes in React · Zod validation (server) and matching client-side checks · multer uploads with type/size limits · central error handler with field-level errors · helmet, CORS, rate-limited auth · dark mode · responsive UI · Docker for API + Mongo · Postman collection.

## Status flow

`draft` → (submit) → `submitted` → `approved` (profile locked) or `rejected` (provider edits, then resubmits → `submitted`)

## Folder structure

```
server/src
  config/       env, constants, db
  models/       User, Provider
  middleware/   auth (protect/authorize), validate, upload, error
  controllers/  auth, provider, admin
  routes/       index.js (all routes, mounted at /api)
  utils/        ApiError, seedAdmin
client/src
  api.js  context/AuthContext.jsx
  components/   Layout (Shell, ProtectedRoute), ui (Field, Alert, Pagination, StatusBadge…)
  pages/        AuthPages, ProviderHome, ProfileEditor, AdminOverview, AdminProviders, AdminProviderDetail
docs/postman_collection.json
```

## Run locally

Requires Node 18+ and MongoDB (local or Atlas).

```bash
# 1. API
cd server
cp .env.example .env        # set JWT_SECRET and MONGO_URI
npm install
npm run dev                 # http://localhost:5000, creates the admin from .env on first start

# 2. Web app (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api and /uploads to :5000)
```

Default demo admin (seeded from `.env.example` in development, or when `SEED_DEMO_ADMIN=true` in production): `admin@example.com` / `Admin@12345`. Sign in at `/login?admin=1` (or click **Admin sign in →** on `/login`). Change the password before deploying for real users.

### Docker (API + MongoDB)
```bash
cp server/.env.example server/.env
docker compose up --build
```

### Deployment (Render/Railway + Vercel/Netlify)
- **Backend (`server/`)**: Set `MONGO_URI` (MongoDB Atlas), `JWT_SECRET`, `CLIENT_URL` (your live frontend URL), `NODE_ENV=production`, and `SEED_DEMO_ADMIN=true` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` if you want the demo admin seeded.
- **Frontend (`client/`)**: Build with `npm run build` (`dist/`). Set `VITE_API_URL=<backend-url>/api` and `VITE_FILE_URL=<backend-url>`. SPA rewrites are included in `client/vercel.json` and `client/public/_redirects`.

## Environment variables

| File | Variable | Purpose |
|---|---|---|
| server/.env | `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | server and auth |
| server/.env | `CLIENT_URL` | allowed CORS origin(s), comma-separated |
| server/.env | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seeded admin account |
| server/.env | `MAX_FILE_SIZE_MB` | upload limit (default 5) |
| client/.env | `VITE_API_URL`, `VITE_FILE_URL` | only for production builds |

## API summary (base `/api`)

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | creates provider |
| POST | `/auth/login` | public | provider or admin |
| GET | `/auth/me` | any user | |
| GET | `/meta` | public | categories, document types |
| GET / PUT | `/provider/profile` | provider | PUT blocked once approved |
| POST | `/provider/photo` | provider | multipart `photo` |
| POST | `/provider/documents` | provider | multipart `type`, `document` |
| DELETE | `/provider/documents/:docId` | provider | |
| POST | `/provider/submit` | provider | validates completeness |
| GET | `/admin/stats` | admin | |
| GET | `/admin/providers` | admin | `search, status, category, page, limit` |
| GET | `/admin/providers/:id` | admin | |
| PATCH | `/admin/providers/:id/review` | admin | `{status: approved\|rejected, remarks}` |

Errors always look like `{ "message": "...", "details": { "field": "reason" } }`. Import `docs/postman_collection.json` (login requests save the token automatically).

## Design decisions and trade-offs

- Uploaded files are served from `/uploads` under random 32-character filenames. For production, move them to S3/Cloudinary or add an authenticated download route.
- JWT is kept in `localStorage` for simplicity; httpOnly cookies would be safer against XSS.
- Admins can only review applications in `submitted` state, which prevents deciding on incomplete drafts.
- Not included yet (bonus): email notifications, Google login, Swagger, tests.

## Deliverables checklist

- [x] Source code, README, `.env.example`, API collection
- [ ] Screenshots (add to `docs/screenshots/`)
- [ ] 3–5 minute demo video
