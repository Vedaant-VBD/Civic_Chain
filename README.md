# CivicChain

CivicChain is a smart-city MVP where citizens can upload evidence of local issues like litter, traffic violations, potholes, or water leakage. The app simulates AI-backed verification and awards redeemable-style Civic Coins for legitimate submissions tied to Sustainable Development Goals.

## Project layout

```text
backend/    Express API, MongoDB models, auth, role gates, verification rules
frontend/   Vite React app, civic issue UI, report and resolution workflows
dist/       Production frontend build output
```

## Run locally

```bash
npm install
copy .env.example .env
npm run dev:server
npm run dev
```

Run the backend and frontend in separate terminals. The Vite app proxies `/api/*`
requests to the Express server on `http://127.0.0.1:4001`.

## Authentication setup

The app now uses MongoDB-backed users, Google Identity Services, and an
HTTP-only JWT cookie.

Required backend variables:

- `MONGODB_URI`: MongoDB Atlas or local MongoDB connection string
- `JWT_SECRET`: random secret with at least 32 characters
- `ADMIN_EMAIL`: optional admin login email, defaults to `admin@civicchain.local`
- `ADMIN_PASSWORD`: optional admin login password, defaults to `Admin@123456`

Public signup always creates a `user` account. Admin accounts are not available
through signup. When the configured admin email/password is used at login, the
backend creates or repairs the MongoDB admin record and keeps that account as
the single superuser. Concerned authorities use the `authority` role and can
only be created from the admin-only authority form.

Google sign-in variables:

- `GOOGLE_CLIENT_ID`: OAuth web client ID used by the backend to verify ID tokens
- `VITE_GOOGLE_CLIENT_ID`: the same public OAuth web client ID for the frontend

Google Cloud Console must include `http://127.0.0.1:5173` and
`http://localhost:5173` in Authorized JavaScript origins.

## Highlights

- Civic reporting workflow with image upload and evidence capture
- Email/password and Google login with MongoDB user persistence
- Citizen issue tracking with pending, assigned, in-progress, and resolved states
- Admin-only concerned authority provisioning for government or RWA users
- Authority completion upload with before/after AI-style resolution verification
- AI-style report validation for category mismatch, missing evidence, and unrelated uploads
- Local persistence for reports in the browser
