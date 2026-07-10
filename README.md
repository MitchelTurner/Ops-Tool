# Ops Tool

Ops Tool is a full-stack drone compliance and operations workspace for organizations that need aircraft records, pilot currency tracking, maintenance history, document retention, CSV telemetry imports, and FAA-style audit package generation.

## Monorepo Structure

- `backend/` – NestJS API with Prisma/Postgres, JWT auth, Stripe billing, BullMQ alerts, CSV imports, and PDF audit export
- `frontend/` – React + Vite + Tailwind app with protected routes, React Query, dashboards, forms, charts, and file upload flows
- `docker-compose.yml` – local Postgres, Redis, backend, and frontend orchestration

## Features

- Multi-tenant organizations with JWT-secured API access
- Fleet management for aircraft lifecycle, registrations, and usage
- Flight logging with manual entry and DJI/Autel CSV import support
- Pilot roster with Part 107 / recurrent training tracking and certifications
- Maintenance scheduling and due-date visibility
- Document vault with expiry alerts and secure upload workflow
- FAA-style PDF audit package generation with expiring-item highlighting
- Stripe checkout + billing portal hooks for plan management
- Daily BullMQ alert processing for upcoming expirations

## Tech Stack

### Backend

- NestJS
- Prisma ORM
- PostgreSQL
- BullMQ + Redis
- Puppeteer
- Stripe
- Nodemailer

### Frontend

- React
- Vite
- Tailwind CSS
- React Query
- React Hook Form
- Recharts

## Local Setup

### 1. Start infrastructure with Docker Compose

```bash
docker compose up --build
```

### 2. Backend setup without Docker

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run build
npm run start:dev
```

Set `DATABASE_URL` to a running Postgres instance and ensure Redis is available for alert jobs.

### 3. Frontend setup without Docker

```bash
cd frontend
npm install
npm run build
npm run dev
```

The Vite dev server proxies `/api` requests to `http://localhost:3000`.

## API & Swagger

When the backend is running, Swagger documentation is available at:

- `http://localhost:3000/api/docs`

## Environment Variables

Backend values are documented in `backend/.env.example`:

- `DATABASE_URL`
- `REDIS_HOST`
- `REDIS_PORT`
- `JWT_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `FRONTEND_URL`

## Notes

- All primary business endpoints are JWT-protected; Stripe webhooks remain public for signature validation.
- Uploaded files are stored under `backend/uploads` during local development.
- Puppeteer is configured for professional PDF export generation in the audit workflow.
