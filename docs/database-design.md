# FMCG Route-to-Market API — Database Design

Logical schema for the FMCG Route-to-Market API. Implemented in `prisma/schema.prisma` (PostgreSQL). The ER diagram source is in `docs/database.dbml` for dbdiagram.io.

## Entities

| Entity | Table | What it stores |
|--------|-------|----------------|
| Distributor | `distributors` | Distribution company information |
| SalesRep | `sales_reps` | Sales representatives |
| Beat | `beats` | Daily routes assigned to reps |
| Outlet | `outlets` | Retail shops |
| Product | `products` | Products and available stock |
| Visit | `visits` | Store check-in records |
| Order | `orders` | Retailer orders |
| OrderItem | `order_items` | Products within each order |

## Relationships

- One Distributor → Many SalesReps
- One Distributor → Many Products
- One SalesRep → Many Beats
- One Beat → Many Outlets
- One Outlet → Many Visits (over time)
- One Outlet → Many Orders
- One Order → Many OrderItems
- One Product → Many OrderItems

## Key Design Decisions

- `Beat` enforces `UNIQUE(sales_rep_id, day_of_week)` — one rep has at most one beat per weekday. `day_of_week` is a `DayOfWeek` enum.
- `Outlet` carries `beat_id` FK directly — an outlet belongs to exactly one beat.
- `Visit` stores a `business_date` column (date in the configured business timezone) with `UNIQUE(sales_rep_id, outlet_id, business_date)` — one check-in per rep/outlet/business day, enforced at the database level rather than on the timestamp.
- `OrderItem` uses `product_id` as the FK and snapshots `sku_code`, `qty`, and `unit_price` at order time, so historical orders are unaffected by later price changes.
- `OrderItem` enforces `UNIQUE(order_id, product_id)` — duplicate SKUs are aggregated before insert.
- `Order.status` uses `OrderStatus` enum (`CONFIRMED`, `REJECTED`); only confirmed orders are persisted per the business rules.
- `Product.sku_code` is **globally unique** across all distributors. Order requests reference SKUs by `sku_code`, so a globally unique code keeps lookups unambiguous. If multi-distributor SKU collisions ever become a requirement, this would move to `UNIQUE(distributor_id, sku_code)`.
- All money columns are `Decimal` — no floating point.
- Timestamps are `timestamptz` stored in UTC; `business_date` is a `date`.

## Constraints Added at Migration Time

The Prisma schema expresses indexes and uniques; the following CHECK constraints are added in the SQL migration:

- `outlets.credit_limit >= 0`, `outlets.current_due >= 0`
- `products.unit_price >= 0`, `products.stock_qty >= 0`
- `order_items.qty > 0`, `order_items.unit_price >= 0`
- `visits.distance_meters >= 0`
- Coordinate bounds enforced at the API layer (lat ±90, lng ±180)
