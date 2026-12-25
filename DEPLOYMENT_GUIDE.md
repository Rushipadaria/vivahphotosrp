# Deployment Guide — Vivah Photos Bharuch

## 1. Provision PostgreSQL
You can run PostgreSQL using the included `docker-compose.yml`:
```bash
POSTGRES_PASSWORD="YOUR_STRONG_DB_PASSWORD" docker compose up -d postgres
```
This automatically initializes all tables from `database/schema/schema.sql`.

## 2. Configure Environment Variables
Copy `.env.example` to `backend/.env` and update:
- `APP_ENV=production`
- `DATABASE_URL=postgresql+psycopg://vivah_user:YOUR_STRONG_DB_PASSWORD@localhost:5432/vivah_photos_bharuch`
- `JWT_SECRET_KEY` (generate using `python -c "import secrets; print(secrets.token_urlsafe(64))"`)
- `CORS_ORIGINS=https://vivahphotosrp.vercel.app`
- `UPLOAD_DIR=/var/data/vivah_photos_uploads` (persistent disk with automated daily backups)

## 3. Bootstrap the Authorized Admin Account
```bash
cd backend
pip install -r requirements.txt
python -m app.cli_create_admin
```

## 4. Run Backend Behind HTTPS Reverse Proxy (Nginx / Caddy)
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4
```
Configure Nginx to terminate TLS/HTTPS, proxy `/api/` to `http://127.0.0.1:8000`, set `client_max_body_size 512M;` for MP4 uploads, and serve the built frontend static files from `frontend/dist/`.

## 5. Build Frontend
```bash
cd frontend
npm ci
VITE_API_BASE_URL=https://yourdomain.com/api npm run build
```
Serve `frontend/dist` with SPA fallback (`try_files $uri /index.html;`).

## 6. Production Checklist
- HTTPS enabled so secure cookies (`Secure` flag) work properly.
- Regular automated backups of both PostgreSQL database and `uploads/` directory.
- Strong unique `JWT_SECRET_KEY` kept strictly in environment variables.
- Configure SMTP for production password-reset emails (in development mode reset tokens are returned directly in API responses for local testing).
