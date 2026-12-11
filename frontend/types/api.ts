/** Types mirror the backend's actual responses (see docs/api-examples.md and src/modules/*). */

export type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export interface HealthResponse {
  status: "ok" | "degraded";
  database: "up" | "down";
  uptime?: number;
  timestamp: string;
}

export interface BeatPlanOutlet {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** null unless lat/lng were sent with the request */
  distance_meters: number | null;
  visited_today: boolean;
}

export interface BeatPlan {
  rep: { id: string; name: string };
  date: string;
  day_of_week: DayOfWeek;
  beat: { id: string; name: string; day_of_week: DayOfWeek } | null;
  outlets: BeatPlanOutlet[];
}

export interface CheckInRequest { sales_rep_id: string; outlet_id: string; lat: number; lng: number }
export interface Visit {
  id: string; sales_rep_id: string; outlet_id: string;
  distance_meters: number; business_date: string; checked_in_at: string;
}
export interface CheckInResponse { visit: Visit }

export interface OrderItemInput { sku_code: string; qty: number }
export interface CreateOrderRequest {
  sales_rep_id: string; outlet_id: string; idempotency_key?: string; items: OrderItemInput[];
}
export interface OrderItem {
  id: string; product_id: string; sku_code: string; qty: number;
  /** decimal strings, e.g. "149.00" */
  unit_price: string; line_total: string;
}
export interface Order {
  id: string; sales_rep_id: string; outlet_id: string;
  status: "CONFIRMED" | "REJECTED"; total_amount: string;
  idempotency_key: string | null; created_at: string; items: OrderItem[];
}
export interface CreateOrderResponse { order: Order }

export type ApiErrorCode =
  | "VALIDATION_ERROR" | "NOT_FOUND" | "OUTLET_NOT_ASSIGNED" | "OUTSIDE_GEOFENCE"
  | "DUPLICATE_CHECK_IN" | "CHECK_IN_REQUIRED" | "PRODUCT_NOT_FOUND"
  | "PRODUCT_NOT_IN_DISTRIBUTOR" | "INSUFFICIENT_STOCK" | "CREDIT_LIMIT_EXCEEDED"
  | "IDEMPOTENCY_KEY_REUSE" | "CONFLICT" | "INTERNAL_ERROR" | "NETWORK_ERROR" | "UNKNOWN";

export interface ApiErrorBody { error: { code: string; message: string; details?: unknown; requestId?: string } }

export interface Rep { id: string; name: string; phone: string; distributor_id: string }
export interface RepListResponse { reps: Rep[] }

export interface Product {
  id: string; sku_code: string; name: string;
  unit_price: string; stock_qty: number; distributor_id: string;
}
export interface ProductListResponse { products: Product[] }

export interface OutletBeat { id: string; name: string; day_of_week: DayOfWeek; sales_rep_id: string }
export interface Outlet {
  id: string; name: string; lat: number; lng: number;
  credit_limit: string; current_due: string; beat: OutletBeat;
}
export interface OutletListResponse { outlets: Outlet[] }

export interface OrderListResponse { orders: Order[] }

export interface Distributor { id: string; name: string; region_code: string; created_at: string }
export interface DistributorListResponse { distributors: Distributor[] }

export interface Visit {
  id: string; sales_rep_id: string; outlet_id: string;
  lat: number; lng: number; distance_meters: number;
  business_date: string; checked_in_at: string;
}
export interface VisitListResponse { visits: Visit[] }
