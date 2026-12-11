"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export const keys = {
  health: ["health"] as const,
  beatPlan: (repId: string, date: string, lat?: number, lng?: number) => ["beat-plan", repId, date, lat ?? null, lng ?? null] as const,
};

export const useHealth = () => useQuery({ queryKey: keys.health, queryFn: api.health, refetchInterval: 30_000 });

export const useBeatPlan = (repId: string | null, date: string, coords?: { lat: number; lng: number }) =>
  useQuery({
    queryKey: keys.beatPlan(repId ?? "", date, coords?.lat, coords?.lng),
    queryFn: () => api.beatPlan(repId!, { date, ...coords }),
    enabled: !!repId,
  });
