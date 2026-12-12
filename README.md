# FMCG Route-to-Market API

A backend REST API for FMCG distributors to manage field sales representatives, scheduled store visits, GPS-based check-ins, and retailer secondary orders.

## Business Workflow

**Beat Planning** → Sales representatives retrieve their daily route with assigned outlets sorted by distance.

**Store Check-in** → Representatives check into stores using GPS coordinates within a 500-metre geofence.

**Order Placement** → After successful check-in, representatives place orders that atomically update inventory and retailer credit balances.

## Key Features

### 1. Beat Planner
- Date-based beat assignment using weekday calculation
- Outlet retrieval with GPS coordinates
- Manual Haversine distance calculation (6,371 km Earth radius)
- Nearest-first outlet sorting when coordinates provided
- Visit tracking for the requested business date

### 2. Store Check-in
- GPS validation with 500-metre geofence (inclusive boundary)
- Duplicate check-in protection via database unique constraint
- Server-generated timestamps in business timezone
- Rep-to-outlet assignment validation

### 3. Order Placement
- Check-in prerequisite for current business date
- Product SKU validation and stock verification
- Outlet credit limit enforcement
- Atomic transaction: order creation, stock deduction, and due update
- Idempotency protection via optional client key

## Tech Stack

| Technology | Purpose |
|------------|---------|
| Node.js 22+ | Runtime environment |
| TypeScript | Type-safe development |
| Express 5 | HTTP server framework |
| PostgreSQL 17 | Relational database |
| Prisma 7 | ORM with PostgreSQL adapter |
| Zod | Schema validation (env, requests) |
| Pino | Structured logging |
| Vitest | Unit and integration testing |
| Supertest | HTTP assertion library |
| Docker Compose | Local PostgreSQL orchestration |

## Architecture

```mermaid
graph LR
    A[HTTP Request] --> B[Route Layer]
    B --> C[Zod Validation]
    C --> D[Controller]
    D --> E[Service Layer]
    E --> F[Repository Layer]
    F --> G[PostgreSQL]
    
    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#ffe1f5
    style D fill:#e1ffe1
    style E fill:#f5e1ff
    style F fill:#ffe1e1
    style G fill:#e1e1ff
```

**Layer Responsibilities:**
- **Route Layer**: Maps HTTP methods to handlers
- **Validation Layer**: Zod schemas validate input parameters and request bodies
- **Controller Layer**: Orchestrates request handling and error propagation
- **Service Layer**: Encapsulates business logic and domain rules
- **Repository Layer**: Database query abstraction using Prisma

## Database Design

### Core Entities

| Entity | Description |
|--------|-------------|
| **Distributor** | Top-level organization owning products and sales reps |
| **SalesRep** | Field sales representative assigned to beats |
| **Beat** | Route assigned to a rep for a specific weekday |
| **Outlet** | Retailer store with GPS coordinates and credit limit |
| **Product** | SKU with unit price and stock quantity |
| **Visit** | GPS check-in record with distance and business date |
| **Order** | Retailer order with total and status |
| **OrderItem** | Order line item with price snapshot |

### Key Relationships

- One Distributor → Many SalesReps
- One SalesRep → Many Beats (different weekdays)
- One Beat → Many Outlets
- One Outlet → Many Visits
- One Outlet → Many Orders
- One Order → Many OrderItems
- One Product → Many OrderItems

### Important Constraints

- **Unique beat per rep per weekday**: Prevents duplicate beat assignments
- **Unique SKU codes**: Ensures product identification
- **Unique check-in per rep/outlet/business date**: Prevents duplicate visits
- **Unique order items per order**: Prevents duplicate product lines
- **Stock non-negative**: Database CHECK constraint
- **Credit limit enforcement**: Conditional update prevents overspending

```mermaid
erDiagram
    Distributor ||--o{ SalesRep : "employs"
    Distributor ||--o{ Product : "owns"
    SalesRep ||--o{ Beat : "assigned"
    Beat ||--o{ Outlet : "contains"
    Outlet ||--o{ Visit : "receives"
    Outlet ||--o{ Order : "places"
    SalesRep ||--o{ Visit : "performs"
    SalesRep ||--o{ Order : "creates"
    Order ||--|{ OrderItem : "contains"
    Product ||--o{ OrderItem : "ordered in"
```

## Getting Started

### Prerequisites
- Node.js 22+
- Docker Desktop (for PostgreSQL)

### Installation

```bash
# Clone the repository
git clone https://github.com/Bharat0304/fmcg-rtm-api.git
cd fmcg-rtm-api

# Install dependencies
npm install

# Configure environment
cp .env.example .env

# Start PostgreSQL
docker compose up -d

# Apply database migrations
npx prisma migrate dev

# Seed database with test data
npx prisma db seed

# Start development server
npm run dev
```

The API will be available at `http://localhost:3000`.

### Environment Variables

```bash
# Application
NODE_ENV=development
PORT=3000

# PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fmcg_rtm?schema=public"

# Business configuration
BUSINESS_TIMEZONE=Asia/Kolkata

# CORS (optional, comma-separated origins)
# CORS_ORIGIN=http://localhost:3000
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# TypeScript type checking
npm run typecheck

# Prisma schema validation
npx prisma validate
```

**Test Coverage:**
- 81 tests across 7 test files
- Unit tests for business date calculations, Haversine distance, health checks
- Integration tests for beat planner, check-in, order placement, and list endpoints
- Concurrent request handling for duplicate prevention
- Transaction rollback verification for failed orders

## API Documentation

### Health Check
```bash
curl http://localhost:3000/health
```

Returns `200` when PostgreSQL is reachable, `503` when down.

### Beat Planner
```bash
curl "http://localhost:3000/api/v1/reps/{repId}/beat-plan?date=2026-12-14&lat=12.9719&lng=77.6412"
```

**Query Parameters:**
- `date` (required): Business date in YYYY-MM-DD format
- `lat`, `lng` (optional): Starting coordinates for distance sorting

**Response:** Rep info, beat details, outlets with distances and visit status

### Store Check-in
```bash
curl -X POST http://localhost:3000/api/v1/visits/check-in \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "{repId}",
    "outlet_id": "{outletId}",
    "lat": 12.9759,
    "lng": 77.6012
  }'
```

**Response:** Visit record with distance, business date, and timestamp

### Order Placement
```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "sales_rep_id": "{repId}",
    "outlet_id": "{outletId}",
    "idempotency_key": "optional-key",
    "items": [
      { "sku_code": "SKU-TEA-500G", "qty": 2 }
    ]
  }'
```

**Response:** Order with items, line totals, and price snapshots

For detailed API examples and error codes, see [`docs/api-examples.md`](docs/api-examples.md). A Postman collection is available at [`postman-collection.json`](postman-collection.json).

## Important Engineering Decisions

### 1. Haversine Distance Calculation
The Haversine formula is implemented manually (`src/common/geo.ts`) using Earth radius of 6,371,000 meters. This provides accurate great-circle distance between GPS coordinates without external dependencies.

### 2. Conditional Stock Updates
Stock deduction uses `UPDATE ... WHERE stock_qty >= qty` (`src/modules/order/order.repository.ts`). This prevents overselling without read-then-write race conditions under default READ COMMITTED isolation.

### 3. Database Transactions
Order placement wraps all writes in a single Prisma transaction. If any step fails (check-in verification, stock deduction, credit update), the entire transaction rolls back, preventing partial state changes.

### 4. Transaction Rollback
Failed orders never persist. The transaction ensures that if stock is insufficient or credit limit exceeded, no order record, no items, and no inventory changes remain in the database.

### 5. Credit Limit Validation
Credit updates use raw SQL: `WHERE current_due + amount <= credit_limit`. This conditional update prevents exceeding the outlet's credit limit without race conditions.

### 6. Idempotency Protection
Optional `idempotency_key` prevents duplicate orders. Same key + same payload returns the original order (200). Same key + different payload is rejected (400). Database unique constraint enforces this at the storage level.

### 7. Duplicate Check-in Prevention
Database unique constraint on `(sales_rep_id, outlet_id, business_date)` prevents duplicate check-ins. Concurrent requests result in one success (201) and one conflict (409).

### 8. Concurrent Order Protection
Conditional stock and credit updates prevent overselling and credit overflow under concurrent requests. Tests verify that two simultaneous orders for limited stock result in one success (201) and one rejection (400).

### 9. Prisma Decimal for Money
All monetary values use `Prisma.Decimal` instead of floating-point numbers. This avoids precision errors in financial calculations (e.g., 0.1 + 0.2 ≠ 0.3 in JavaScript).

### 10. Query Efficiency
- Batch queries fetch all outlets in a single request with `include`
- Indexes on foreign keys and query patterns (beat_id, outlet_id, business_date)
- No N+1 query patterns in the codebase

## Project Structure

```
fmcg-rtm-api/
├── src/
│   ├── app.ts                    # Express app configuration
│   ├── server.ts                 # Server entry point
│   ├── config/
│   │   └── env.ts                # Environment validation
│   ├── lib/
│   │   ├── prisma.ts             # Prisma client singleton
│   │   └── logger.ts             # Pino logger
│   ├── common/
│   │   ├── businessDate.ts       # Date utilities
│   │   ├── errors.ts             # Error classes
│   │   └── geo.ts                # Haversine distance
│   ├── middleware/
│   │   ├── errorHandler.ts       # Global error handler
│   │   ├── notFound.ts           # 404 handler
│   │   └── requestLogger.ts      # Request logging
│   ├── modules/
│   │   ├── beat/                 # Beat planner module
│   │   ├── catalog/              # Reference data endpoints
│   │   ├── health/               # Health check
│   │   ├── order/                # Order placement
│   │   └── visits/               # Store check-in
│   └── repositories/
│       └── reference.repository.ts
├── prisma/
│   ├── schema.prisma             # Database schema
│   ├── seed.ts                   # Seed script
│   └── migrations/               # Migration files
├── tests/
│   ├── integration/              # Integration tests
│   └── unit/                     # Unit tests
├── docs/
│   ├── api-examples.md           # API documentation
│   ├── business-rules.md         # Business rules specification
│   ├── database-design.md         # Database design notes
│   └── requirements.md           # Original requirements
├── .env.example                  # Environment template
├── docker-compose.yml            # PostgreSQL Docker config
├── package.json                  # Dependencies and scripts
└── postman-collection.json       # Postman collection
```

## Limitations and Future Improvements

**Current Limitations:**
- No authentication or authorization
- No role-based access control
- No background job queues for async processing
- No real-time notifications

**Potential Future Improvements:**
- JWT-based authentication for sales reps
- RBAC for distributor admin access
- Message queue for order processing and notifications
- Analytics dashboard for sales performance
- Mobile app integration for field representatives
- Advanced routing algorithms with traffic data

For detailed development setup and manual testing procedures, see [`docs/DEVELOPMENT_GUIDE.md`](docs/DEVELOPMENT_GUIDE.md).
