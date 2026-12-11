"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export const keys = {
  health: ["health"] as const,
  beatPlan: (repId: string, date: string, lat?: number, lng?: number) => ["beat-plan", repId, date, lat ?? null, lng ?? null] as const,
  reps: ["reps"] as const,
  products: ["products"] as const,
  outlets: ["outlets"] as const,
  orders: (f?: { sales_rep_id?: string; outlet_id?: string }) =>
    ["orders", f?.sales_rep_id ?? null, f?.outlet_id ?? null] as const,
  distributors: ["distributors"] as const,
  visits: (f?: { sales_rep_id?: string; outlet_id?: string; business_date?: string }) =>
    ["visits", f?.sales_rep_id ?? null, f?.outlet_id ?? null, f?.business_date ?? null] as const,
};

export const useHealth = () => useQuery({ queryKey: keys.health, queryFn: api.health, refetchInterval: 30_000 });

export const useBeatPlan = (repId: string | null, date: string, coords?: { lat: number; lng: number }) =>
  useQuery({
    queryKey: keys.beatPlan(repId ?? "", date, coords?.lat, coords?.lng),
    queryFn: () => api.beatPlan(repId!, { date, ...coords }),
    enabled: !!repId,
  });

export const useRepList = () => useQuery({ queryKey: keys.reps, queryFn: api.reps });
export const useProductList = () => useQuery({ queryKey: keys.products, queryFn: api.products });
export const useOutletList = () => useQuery({ queryKey: keys.outlets, queryFn: api.outlets });
export const useOrderList = (f?: { sales_rep_id?: string; outlet_id?: string }) =>
  useQuery({ queryKey: keys.orders(f), queryFn: () => api.orders(f) });
export const useDistributorList = () => useQuery({ queryKey: keys.distributors, queryFn: api.distributors });
export const useVisitList = (f?: { sales_rep_id?: string; outlet_id?: string; business_date?: string }) =>
  useQuery({ queryKey: keys.visits(f), queryFn: () => api.visits(f) });
