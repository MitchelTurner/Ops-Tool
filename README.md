# Ops Tool

Ops Tool is a full-stack drone compliance and operations workspace for organizations that need aircraft records, pilot currency tracking, maintenance history, document retention, CSV telemetry imports, Part 108/BVLOS authorizations, incident workflows, and FAA-style audit package generation.

## Monorepo Structure

- `backend/` – NestJS API with Prisma/Postgres, JWT + refresh tokens, RBAC, Stripe billing, BullMQ alerts, CSV imports, and PDF audit export
- `frontend/` – React + Vite + Tailwind app with protected routes, React Query, dashboards, forms, charts, and file upload flows
- `docker-compose.yml` – local Postgres, Redis, backend, and frontend orchestration (runs Prisma migrations on backend boot)

## Features

- Multi-tenant organizations with JWT + refresh-token auth and role-based access (OWNER / ADMIN / VIEWER)
- Team invites and member role management
- Fleet management with Remote ID / DAA equipage tracking
- Flight logging with immutable records, amendment trail, pre/post-flight checklists, and DJI/Autel CSV import
- Authorization registry (Part 108 / waiver / COA) linked to flights with altitude/expiry validation
- Incident reporting workflow
- Pilot roster with Part 107 / medical / recurrent training tracking and certifications
- Maintenance scheduling and due-date visibility
- Document vault with authenticated downloads, expiry alerts, and upload size/type limits
- FAA-style PDF audit package generation with HTML escaping and expiring-item highlighting
- Stripe checkout + billing portal with plan sync from webhooks
- Daily BullMQ alert processing for upcoming expirations (pilots, medicals, authorizations, documents, maintenance)
- Change audit log for compliance traceability

## Tech Stack

### Backend

- NestJS + Throttler
- Prisma ORM + PostgreSQL migrations
- BullMQ + Redis
- Puppeteer
- Stripe
- Nodemailer

### Frontend

- React
- Vite
- Tailwind CSS
- React Query
- React Hook Form + Zod
- Recharts

## Local Setup

### 1. Start infrastructure with Docker Compose

```bash
docker compose up --build
```

The backend container runs `prisma migrate deploy` before starting.

### 2. Backend setup without Docker

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run prisma:generate
npm run build
npm run start:dev
```

Set `DATABASE_URL` to a running Postgres instance and ensure Redis is available for alert jobs.

### 3. Frontend setup without Docker

```bash
cd frontend
cp .env.example .env
npm install
npm run build
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:3000`.

### Railway frontend service

1. Create a second Railway service with root directory `frontend`
2. Set build/start from `frontend/railway.toml` (`npm run build` / `npm run start`)
3. Set build-time env `VITE_API_BASE_URL` to your backend public URL + `/api`  
   Example: `https://<backend>.up.railway.app/api`
4. Set backend `FRONTEND_URL` to the frontend public URL (CORS)
5. Open the frontend URL → landing page → **Create workspace**

## API & Swagger

When the backend is running, Swagger documentation is available at:

- `http://localhost:3000/api/docs`

## Environment Variables

Backend values are documented in `backend/.env.example`:

- `DATABASE_URL`
- `REDIS_HOST` / `REDIS_PORT`
- `JWT_SECRET` / `JWT_EXPIRES_IN` / `REFRESH_TOKEN_DAYS`
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRICE_PRO` / `STRIPE_PRICE_ENTERPRISE`
- `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`
- `FRONTEND_URL`

## Notes

- Prisma is used at **runtime** for all database queries (not only migrations). The NestJS API instantiates `PrismaService` on boot and every request path that touches Postgres goes through it.
- Mutating endpoints require OWNER or ADMIN; VIEWER is read-only. Flight soft-delete is OWNER-only.
- Organization `plan` is managed by Stripe webhooks — it cannot be set via the org update API.
- Uploaded files are stored under `backend/uploads` and served only through authenticated `/api/documents/:id/download`.
- Flight logs are append-only; use amendments for corrections and soft-delete (with reason) for removal.
- Rate limiting is enabled globally; auth endpoints have tighter limits.
- CORS is restricted to `FRONTEND_URL` (plus local Vite defaults).
- Backend Docker image installs OpenSSL and keeps Alpine libssl compatibility symlinks so Prisma engines can detect `openssl-3.0.x` on Alpine 3.21+. Local `DATABASE_URL` uses `sslmode=disable` because Compose Postgres has no TLS.
- Railway: set the service root to `backend`. Start command is `npm run start:migrate` (migrate then listen on `0.0.0.0:$PORT`). Health check: `/health`. Redis is optional — without `REDIS_URL` / `REDIS_HOST`, alert jobs are skipped so boot is not blocked.
