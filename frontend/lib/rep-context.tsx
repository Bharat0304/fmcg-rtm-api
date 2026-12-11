"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface SavedRep { id: string; name: string }
interface RepCtx {
  reps: SavedRep[]; activeRepId: string | null; ready: boolean;
  setActiveRepId: (id: string | null) => void;
  saveRep: (r: SavedRep) => void; removeRep: (id: string) => void;
}
const KEY = "routeflow.reps.v1";
const Ctx = createContext<RepCtx | null>(null);

/**
 * The backend has no "list sales reps" endpoint. Reps are therefore added by ID and
 * verified through the beat-plan endpoint (which returns the rep's real name), then
 * remembered in this browser only.
 */
export function RepProvider({ children }: { children: ReactNode }) {
  const [reps, setReps] = useState<SavedRep[]>([]);
  const [activeRepId, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (raw?.reps) { setReps(raw.reps); setActive(raw.active ?? raw.reps[0]?.id ?? null); }
    } catch { /* ignore corrupt storage */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ reps, active: activeRepId })); } catch { /* storage unavailable */ }
  }, [reps, activeRepId, ready]);

  const saveRep = useCallback((r: SavedRep) => {
    setReps((p) => [...p.filter((x) => x.id !== r.id), r]);
    setActive(r.id);
  }, []);
  const removeRep = useCallback((id: string) => {
    setReps((p) => p.filter((x) => x.id !== id));
    setActive((a) => (a === id ? null : a));
  }, []);

  const value = useMemo(() => ({ reps, activeRepId, ready, setActiveRepId: setActive, saveRep, removeRep }), [reps, activeRepId, ready, saveRep, removeRep]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useReps = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useReps must be used inside RepProvider");
  return c;
};
