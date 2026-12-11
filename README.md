# FMCG Route-to-Market API

Backend API for managing field sales operations: daily beat planning, store check-ins, and retailer orders.

## Stack

- Node.js + TypeScript (ESM, run via `tsx`)
- Express 5
- PostgreSQL 17 + Prisma 7 (`@prisma/adapter-pg`)
- Zod (env/request validation), Pino (logging), Helmet, CORS
- Vitest + Supertest

## Prerequisites

- Node.js 22+
- Docker Desktop (for local PostgreSQL)

## Setup

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma migrate dev
npx prisma db seed
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with watch mode (`tsx watch`) |
| `npm start` | Start server |
| `npm run build` | TypeScript typecheck/build (`tsc`, `noEmit`) |
| `npm test` | Run tests once (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:generate` | Regenerate Prisma client |
| `npm run db:migrate` | Create/apply migrations (`prisma migrate dev`) |
| `npm run db:seed` | Seed database (idempotent) |
| `npm run db:studio` | Open Prisma Studio |

## Frontend

A Next.js dashboard lives in `frontend/` (separate package — own `package.json`):

```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3000
npm install
npm run dev                  # http://localhost:3001
```

Pages: dashboard, beat planner (map + distance sorting), store check-in, order placement. Types in `frontend/types/api.ts` mirror the backend contract exactly. In development CORS allows all origins; in production set backend `CORS_ORIGIN` to include the frontend origin.

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness + database connectivity |
| GET | `/api/v1/reps/:repId/beat-plan` | Daily beat plan with outlets sorted by distance |
| POST | `/api/v1/visits/check-in` | GPS store check-in (500 m geofence) |
| POST | `/api/v1/orders` | Place retailer order (atomic stock + credit update) |

Full request/response examples and error codes: [`docs/api-examples.md`](docs/api-examples.md). A Postman collection is at [`postman-collection.json`](postman-collection.json).

## Health check

```bash
curl http://localhost:5000/health
```

Returns `200` with `{ "status": "ok", "database": "up", ... }` when PostgreSQL is reachable, or `503` with `"database": "down"` when it is not.

## Project layout

```
src/
  app.ts               Express app (middleware, routes, error handlers) — importable without listening
  server.ts            Entry point: listen + graceful shutdown
  config/env.ts        Zod-validated environment variables (fails fast)
  lib/prisma.ts        Prisma client singleton (PrismaPg adapter)
  lib/logger.ts        Pino logger
  common/errors.ts     AppError + HTTP error helpers
  middleware/          request logging, not-found, error handler
  modules/             Feature modules (health, beat, order, visits)
prisma/                Schema, migrations, seed
tests/                 Vitest + Supertest tests
docs/                  Requirements, business rules, DB design, DBML
```

## Environment variables

See `.env.example`: `NODE_ENV`, `PORT`, `DATABASE_URL`, `BUSINESS_TIMEZONE`, `CORS_ORIGIN` (optional, comma-separated origins; unset allows all in dev).
