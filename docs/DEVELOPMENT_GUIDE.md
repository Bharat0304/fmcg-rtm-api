# Development Guide

This guide helps developers set up, run, and manually test the FMCG Route-to-Market API.

## Prerequisites

- Node.js 22+
- Docker Desktop (for PostgreSQL)
- Git

## Local Installation

```bash
# Clone the repository
git clone https://github.com/Bharat0304/fmcg-rtm-api.git
cd fmcg-rtm-api

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

## Environment Configuration

The `.env` file should contain:

```bash
NODE_ENV=development
PORT=3000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fmcg_rtm?schema=public"
BUSINESS_TIMEZONE=Asia/Kolkata
# CORS_ORIGIN=http://localhost:3000  # Optional
```

**Environment Variables:**
- `NODE_ENV`: `development`, `test`, or `production`
- `PORT`: Server port (default: 3000)
- `DATABASE_URL`: PostgreSQL connection string
- `BUSINESS_TIMEZONE`: Timezone for business date calculations (default: Asia/Kolkata)
- `CORS_ORIGIN`: Comma-separated allowed origins (optional; allows all in development)

## Docker Setup

### Start PostgreSQL

```bash
docker compose up -d
```

This starts PostgreSQL 17 with:
- Database: `fmcg_rtm`
- User: `postgres`
- Password: `postgres`
- Port: `5432`

### Verify PostgreSQL is running

```bash
docker compose ps
```

You should see `fmcg-rtm-postgres` with status `Up`.

### Stop PostgreSQL

```bash
docker compose down
```

### View PostgreSQL logs

```bash
docker compose logs postgres
```

## Database Operations

### Apply Migrations

```bash
npx prisma migrate dev
```

This applies all pending migrations to the database.

### Reset Database (Warning: Deletes all data)

```bash
npx prisma migrate reset
```

This drops all tables, re-applies migrations, and runs the seed script.

### Seed Database

```bash
npx prisma db seed
```

The seed script creates:
- 1 Distributor (Sharma Distributors)
- 2 Sales Reps (Arun Kumar, Meena Iyer)
- 2 Beats (Monday, Tuesday)
- 5 Outlets with GPS coordinates and credit limits
- 5 Products with SKU codes and stock quantities

The seed script is idempotent and can be run multiple times safely.

### Open Prisma Studio

```bash
npm run db:studio
```

This opens a web-based database viewer at `http://localhost:5555`.

## Running the Backend

### Development Mode

```bash
npm run dev
```

Starts the server with hot-reload via `tsx watch`. The API will be available at `http://localhost:3000`.

### Production Mode

```bash
npm run build
npm start
```

Builds TypeScript and starts the server.

## Running Automated Tests

### Run All Tests

```bash
npm test
```

Runs all unit and integration tests once.

### Run Tests in Watch Mode

```bash
npm run test:watch
```

Re-runs tests on file changes.

### TypeScript Type Checking

```bash
npm run typecheck
```

Validates TypeScript types without emitting files.

### Prisma Schema Validation

```bash
npx prisma validate
```

Validates the Prisma schema against the database.

## Troubleshooting

### PostgreSQL Connection Refused

**Error:** `Connection refused at localhost:5432`

**Solution:** Ensure Docker is running and PostgreSQL container is started:
```bash
docker compose up -d
```

### Migration Already Applied

**Error:** `Migration already applied`

**Solution:** This is normal. The migration is already in the database. Continue with seeding.

### Port Already in Use

**Error:** `Error: listen EADDRINUSE: address already in use :::3000`

**Solution:** Either stop the process using port 3000 or change the PORT in `.env`.

### Seed Script Fails

**Error:** Seed script fails with database errors

**Solution:** Reset the database:
```bash
npx prisma migrate reset
```

## Importing Postman Collection

1. Open Postman
2. Click **Import** in the top left
3. Select `postman-collection.json` from the project root
4. The collection will be imported with 4 requests:
   - Health
   - Beat Plan (with coordinates)
   - Store Check-in
   - Place Order

5. Update the `baseUrl` variable to `http://localhost:3000`
6. Update `repId` and `outletId` variables with seeded IDs (see below)

## Seeded Data Reference

### IDs from Seed Script

**Distributor:**
- ID: `a0000000-0000-4000-8000-000000000001`
- Name: Sharma Distributors

**Sales Reps:**
- Rep 1: `b0000000-0000-4000-8000-000000000001` (Arun Kumar)
- Rep 2: `b0000000-0000-4000-8000-000000000002` (Meena Iyer)

**Beats:**
- Beat 1: `c0000000-0000-4000-8000-000000000001` (Monday - Koramangala Morning Beat)
- Beat 2: `c0000000-0000-4000-8000-000000000002` (Tuesday - Indiranagar Evening Beat)

**Outlets:**
- Outlet 1: `d0000000-0000-4000-8000-000000000001` (KR Market General Stores) - Beat 1
- Outlet 2: `d0000000-0000-4000-8000-000000000002` (MG Road Supermarket) - Beat 1
- Outlet 3: `d0000000-0000-4000-8000-000000000003` (Jayanagar Kirana) - Beat 1
- Outlet 4: `d0000000-0000-4000-8000-000000000004` (Indiranagar Fresh Mart) - Beat 2
- Outlet 5: `d0000000-0000-4000-8000-000000000005` (HSR Layout Daily Needs) - Beat 2

**Products:**
- SKU-TEA-500G: Assam Tea 500g (₹100.00, stock: 50)
- SKU-RICE-1KG: Basmati Rice 1kg (₹149.00, stock: 120)
- SKU-OIL-1L: Sunflower Oil 1L (₹175.00, stock: 80)
- SKU-SOAP-100G: Bath Soap 100g (₹35.00, stock: 200)
- SKU-SUGAR-1KG: Sugar 1kg (₹45.00, stock: 150)

## Manual Testing Workflow

### 1. Health Endpoint

```bash
curl http://localhost:3000/health
```

**Expected Response:**
```json
{
  "status": "ok",
  "database": "up",
  "timestamp": "2026-12-12T08:00:00.000Z"
}
```

### 2. Beat Planner for Monday

Use Rep 1 (Arun Kumar) who has a Monday beat:

```bash
curl "http://localhost:3000/api/v1/reps/b0000000-0000-4000-8000-000000000001/beat-plan?date=2026-12-15"
```

**Expected Response:** Returns beat info with 3 outlets (KR Market, MG Road, Jayanagar). `visited_today` should be `false` for all.

### 3. Beat Planner for Tuesday

Use Rep 1 who has no Tuesday beat:

```bash
curl "http://localhost:3000/api/v1/reps/b0000000-0000-4000-8000-000000000001/beat-plan?date=2026-12-16"
```

**Expected Response:** Returns `beat: null` and empty `outlets` array.

### 4. Beat Planner with GPS Coordinates

Add coordinates to enable distance sorting:

```bash
curl "http://localhost:3000/api/v1/reps/b0000000-0000-4000-8000-000000000001/beat-plan?date=2026-12-15&lat=12.9759&lng=77.6012"
```

**Expected Response:** Outlets sorted by distance from the given coordinates. `distance_meters` is populated for each outlet.

### 5. Successful Check-in

Check into KR Market General Stores:

```bash
curl -X POST http://localhost:3000/api/v1/visits/check-in \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "lat": 12.9759,
    "lng": 77.6012
  }'
```

**Expected Response:** HTTP 201 with visit record including `distance_meters`, `business_date`, and `checked_in_at`.

### 6. Duplicate Check-in

Try the same check-in again:

```bash
curl -X POST http://localhost:3000/api/v1/visits/check-in \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "lat": 12.9759,
    "lng": 77.6012
  }'
```

**Expected Response:** HTTP 409 with error code `DUPLICATE_CHECK_IN`.

### 7. Outside-Geofence Rejection

Try checking in from a far location:

```bash
curl -X POST http://localhost:3000/api/v1/visits/check-in \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "lat": 13.5,
    "lng": 78.5
  }'
```

**Expected Response:** HTTP 400 with error code `OUTSIDE_GEOFENCE`.

### 8. Successful Order

Place an order after successful check-in:

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "items": [
      { "sku_code": "SKU-TEA-500G", "qty": 2 },
      { "sku_code": "SKU-RICE-1KG", "qty": 1 }
    ]
  }'
```

**Expected Response:** HTTP 201 with order record, items with price snapshots, and total amount.

### 9. Idempotency Test

Send the same order with an idempotency key:

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "idempotency_key": "test-idempotency-1",
    "items": [
      { "sku_code": "SKU-TEA-500G", "qty": 1 }
    ]
  }'
```

**Expected Response:** HTTP 201 on first request, HTTP 200 on second request with same order ID.

### 10. Insufficient Stock

Try ordering more than available stock:

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "items": [
      { "sku_code": "SKU-TEA-500G", "qty": 100 }
    ]
  }'
```

**Expected Response:** HTTP 400 with error code `INSUFFICIENT_STOCK`. No order created, no stock deducted.

### 11. Credit Limit Exceeded

KR Market has credit limit 10000 and current due 2000 (remaining: 8000). Try ordering more:

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000001",
    "items": [
      { "sku_code": "SKU-OIL-1L", "qty": 100 }
    ]
  }'
```

**Expected Response:** HTTP 400 with error code `CREDIT_LIMIT_EXCEEDED`. No order created, no due updated.

### 12. Order Without Check-in

Try ordering for an outlet without check-in:

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "b0000000-0000-4000-8000-000000000001",
    "outlet_id": "d0000000-0000-4000-8000-000000000002",
    "items": [
      { "sku_code": "SKU-TEA-500G", "qty": 1 }
    ]
  }'
```

**Expected Response:** HTTP 400 with error code `CHECK_IN_REQUIRED`.

### 13. Transaction Rollback Verification

Use Prisma Studio to verify:

```bash
npm run db:studio
```

After a failed order (insufficient stock or credit limit):
1. Check `orders` table - no new order should exist
2. Check `products` table - stock quantities should be unchanged
3. Check `outlets` table - `current_due` should be unchanged

After a successful order:
1. Check `orders` table - new order with status `CONFIRMED`
2. Check `order_items` table - line items with price snapshots
3. Check `products` table - stock quantities decreased by ordered amounts
4. Check `outlets` table - `current_due` increased by order total

## Verifying Database Changes

### Check Product Stock

```bash
docker exec -it fmcg-rtm-postgres psql -U postgres -d fmcg_rtm -c "SELECT sku_code, stock_qty FROM products;"
```

### Check Outlet Due

```bash
docker exec -it fmcg-rtm-postgres psql -U postgres -d fmcg_rtm -c "SELECT name, credit_limit, current_due FROM outlets;"
```

### Check Recent Orders

```bash
docker exec -it fmcg-rtm-postgres psql -U postgres -d fmcg_rtm -c "SELECT id, total_amount, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5;"
```

### Check Visits

```bash
docker exec -it fmcg-rtm-postgres psql -U postgres -d fmcg_rtm -c "SELECT sales_rep_id, outlet_id, business_date, distance_meters FROM visits ORDER BY checked_in_at DESC LIMIT 5;"
```

## Common Development Tasks

### Add a New Migration

```bash
npx prisma migrate dev --name migration_name
```

### Regenerate Prisma Client

```bash
npm run db:generate
```

### View Database Schema

```bash
npx prisma studio
```

### Reset Test Database

```bash
NODE_ENV=test npx prisma migrate reset
```

## Additional Resources

- [README.md](../README.md) - Project overview and architecture
- [docs/api-examples.md](api-examples.md) - Detailed API documentation
- [docs/business-rules.md](business-rules.md) - Business rules specification
- [docs/requirements.md](requirements.md) - Original assignment requirements
