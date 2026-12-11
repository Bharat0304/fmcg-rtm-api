import type {
  ApiErrorBody, ApiErrorCode, BeatPlan, CheckInRequest, CheckInResponse,
  CreateOrderRequest, CreateOrderResponse, HealthResponse,
  OrderListResponse, OutletListResponse, ProductListResponse, RepListResponse,
  DistributorListResponse, VisitListResponse,
} from "@/types/api";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T & { _status: number }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", `Cannot reach the API at ${API_URL}. Check that the backend is running.`, 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const e = (body as ApiErrorBody | null)?.error;
    // /health returns a non-envelope 503 body; pass it through as data
    if (path === "/health" && body) return { ...body, _status: res.status };
    throw new ApiError((e?.code as ApiErrorCode) ?? "UNKNOWN", e?.message ?? `Request failed (${res.status})`, res.status, e?.details, e?.requestId);
  }
  return { ...body, _status: res.status };
}

export const api = {
  health: () => request<HealthResponse>("/health"),
  beatPlan: (repId: string, p: { date: string; lat?: number; lng?: number }) => {
    const q = new URLSearchParams({ date: p.date });
    if (p.lat !== undefined && p.lng !== undefined) { q.set("lat", String(p.lat)); q.set("lng", String(p.lng)); }
    return request<BeatPlan>(`/api/v1/reps/${encodeURIComponent(repId)}/beat-plan?${q}`);
  },
  checkIn: (b: CheckInRequest) => request<CheckInResponse>("/api/v1/visits/check-in", { method: "POST", body: JSON.stringify(b) }),
  /** status 201 = created, 200 = idempotent replay */
  createOrder: (b: CreateOrderRequest) => request<CreateOrderResponse>("/api/v1/orders", { method: "POST", body: JSON.stringify(b) }),
  orders: (f?: { sales_rep_id?: string; outlet_id?: string }) => {
    const q = new URLSearchParams();
    if (f?.sales_rep_id) q.set("sales_rep_id", f.sales_rep_id);
    if (f?.outlet_id) q.set("outlet_id", f.outlet_id);
    const suffix = q.size ? `?${q}` : "";
    return request<OrderListResponse>(`/api/v1/orders${suffix}`);
  },
  reps: () => request<RepListResponse>("/api/v1/reps"),
  products: () => request<ProductListResponse>("/api/v1/products"),
  outlets: () => request<OutletListResponse>("/api/v1/outlets"),
  distributors: () => request<DistributorListResponse>("/api/v1/distributors"),
  visits: (f?: { sales_rep_id?: string; outlet_id?: string; business_date?: string }) => {
    const q = new URLSearchParams();
    if (f?.sales_rep_id) q.set("sales_rep_id", f.sales_rep_id);
    if (f?.outlet_id) q.set("outlet_id", f.outlet_id);
    if (f?.business_date) q.set("business_date", f.business_date);
    const suffix = q.size ? `?${q}` : "";
    return request<VisitListResponse>(`/api/v1/visits${suffix}`);
  },
};
