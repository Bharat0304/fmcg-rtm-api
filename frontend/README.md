# RouteFlow — Frontend

Next.js (App Router) + TypeScript + Tailwind v4 + TanStack Query, for the FMCG RTM API in the parent folder.

## Setup
```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3000
npm install
npm run dev                  # http://localhost:3001
```
The backend defaults to port 3000, so the frontend dev server runs on **3001**.
If the backend sets `CORS_ORIGIN`, include `http://localhost:3001`.

## Scripts
`npm run dev` · `npm run build` · `npm run typecheck`

## Notes
- Pages: dashboard, beat planner (GPS distance sorting), check-in (geolocation + manual coords), orders (placement form + history), outlets (credit utilisation), products (stock status).
- Sales reps are listed from `GET /api/v1/reps`; the selection is remembered in this browser only.
- Order placement requires a same-day check-in at the outlet (backend enforced); only checked-in outlets are selectable.
