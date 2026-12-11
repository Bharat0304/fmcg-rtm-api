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
- The API has no list endpoints (reps, outlets, products, orders). Sales reps are added by ID in the top bar,
  verified through the beat-plan endpoint, and remembered in this browser only.
- Nothing on screen is fabricated: widgets that need missing endpoints are listed as unavailable.
