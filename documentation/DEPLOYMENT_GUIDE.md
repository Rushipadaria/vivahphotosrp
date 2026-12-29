# Deployment Guide — Vercel (Frontend) & Render (Backend)

## 1. PostgreSQL Database
Provision a managed PostgreSQL instance (Render PostgreSQL, Neon, Supabase, or Railway). Copy its connection string (`DATABASE_URL`). Ensure SSL is enabled (`PG_SSL=true`).

## 2. Backend Deployment on Render
The repository includes [render.yaml](../render.yaml). Or configure manually:
- **Root Directory:** `backend`
- **Runtime:** Node
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm run migrate:prod && npm start`
- **Health Check Path:** `/health`

### Required Backend Environment Variables
| Variable | Value / Description |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | PostgreSQL connection string |
| `PG_SSL` | `true` |
| `JWT_SECRET_KEY` | Strong random secret (min 32+ chars) |
| `JWT_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | Your Vercel URL (e.g. `https://vivahphotos.vercel.app`) |
| `CORS_ORIGIN` | Same Vercel URL (comma-separated if multiple domains) |
| `STORAGE_BACKEND` | `s3` (recommended for Render so uploads persist across deploys) or `local` |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Required when `STORAGE_BACKEND=s3` (works with AWS S3, Cloudflare R2, Backblaze B2, MinIO) |

### Post-Deploy One-Time Setup
Run inside Render Shell:
```bash
npm run seed:services
ADMIN_SEED_EMAIL=vivahphotosrp@gmail.com ADMIN_SEED_PASSWORD="YourStrongPasswordHere" npm run seed:admin
```

## 3. Frontend Deployment on Vercel
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- SPA routing rewrite is already configured in [vercel.json](../frontend/vercel.json).

### Required Frontend Environment Variable
| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://your-render-service.onrender.com/api` |

## 4. Verification Checklist
1. Open `https://your-render-service.onrender.com/health` and confirm `"status": "ok"` and `"database": { "status": "connected" }`.
2. Open your Vercel URL and confirm homepage, services, about, portfolio, videos, and contact pages load.
3. Submit the contact form and confirm WhatsApp opens with `919898714618` and the encoded message.
4. Sign in at `/admin/login` with your seeded admin account.
5. Create a test client with portal login credentials, create a booking, record a payment, create an album, upload photos, and verify client portal access, photo selection, ZIP downloads, and Excel exports.
