"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, LocateFixed, MapPin } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { keys, useBeatPlan } from "@/hooks/use-api";
import { useReps } from "@/lib/rep-context";
import { formatDistance, todayInBusinessTz, titleCase } from "@/lib/utils";
import type { Visit } from "@/types/api";
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "@/components/layout/page-header";

function getPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10_000 },
    ),
  );
}

const inRange = (lat: number, lng: number) => lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

export function CheckInView() {
  const { activeRepId, ready } = useReps();
  const date = todayInBusinessTz();
  const plan = useBeatPlan(activeRepId, date);
  const queryClient = useQueryClient();

  const [outletId, setOutletId] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Visit | null>(null);

  const outlets = plan.data?.outlets ?? [];

  async function useMyLocation() {
    setLocating(true);
    setError(null);
    try {
      const pos = await getPosition();
      setLat(pos.lat.toFixed(6));
      setLng(pos.lng.toFixed(6));
    } catch {
      setError("Could not get your location. Enter coordinates manually.");
    } finally {
      setLocating(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    const la = Number(lat);
    const ln = Number(lng);
    if (!outletId) return setError("Select an outlet.");
    if (!lat || !lng || Number.isNaN(la) || Number.isNaN(ln) || !inRange(la, ln)) {
      return setError("Enter valid GPS coordinates (lat −90..90, lng −180..180).");
    }
    if (!activeRepId) return setError("Select a sales rep first.");

    setBusy(true);
    try {
      const res = await api.checkIn({ sales_rep_id: activeRepId, outlet_id: outletId, lat: la, lng: ln });
      setResult(res.visit);
      setOutletId("");
      queryClient.invalidateQueries({ queryKey: ["beat-plan"] });
      queryClient.invalidateQueries({ queryKey: ["visits"] });
    } catch (x) {
      setError(x instanceof ApiError ? x.message : "Check-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Store Check-in" description="Record a GPS-verified visit to an outlet on today's beat." />
      {!ready || plan.isLoading ? (
        <Card className="p-5"><Skeleton className="h-40" /></Card>
      ) : !activeRepId ? (
        <Card><EmptyState icon={<MapPin className="h-5 w-5" />} title="Select a sales rep" description="Choose a rep in the top bar to load their outlets." /></Card>
      ) : plan.isError ? (
        <Card><EmptyState icon={<AlertTriangle className="h-5 w-5" />} title="Could not load beat plan" description={plan.error instanceof ApiError ? plan.error.message : "Unexpected error."} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader title="Today's outlets" description={plan.data?.beat ? `${plan.data.rep.name} · ${plan.data.beat.name}` : `${plan.data?.rep.name} · ${titleCase(plan.data?.day_of_week ?? "")} — no beat assigned`} />
            {!plan.data?.beat ? (
              <EmptyState icon={<MapPin className="h-5 w-5" />} title="No beat today" description="This rep has no beat scheduled for today." />
            ) : (
              <ul className="divide-y divide-line">
                {outlets.map((o) => (
                  <li key={o.id}>
                    <button type="button" disabled={o.visited_today}
                      onClick={() => setOutletId(o.id)}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left ${o.visited_today ? "opacity-60" : "hover:bg-subtle"} ${outletId === o.id ? "bg-subtle" : ""} cursor-pointer disabled:cursor-not-allowed`}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{o.name}</p>
                        <p className="font-mono text-xs text-faint">{o.lat.toFixed(4)}, {o.lng.toFixed(4)}</p>
                      </div>
                      {o.visited_today
                        ? <Badge tone="success"><CheckCircle2 className="h-3 w-3" />Visited</Badge>
                        : outletId === o.id
                          ? <Badge tone="success">Selected</Badge>
                          : <Badge>Pending</Badge>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Check in" description="Must be within 500 m of the outlet." />
            <form onSubmit={submit} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted">Outlet</label>
                <p className="rounded-lg border border-line bg-subtle px-3 py-2 text-sm">
                  {outlets.find((o) => o.id === outletId)?.name ?? "— select on the left —"}
                </p>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="lat" className="mb-1 block text-xs font-medium text-muted">Latitude</label>
                  <input id="lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="12.9719"
                    className="h-9 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm" />
                </div>
                <div className="flex-1">
                  <label htmlFor="lng" className="mb-1 block text-xs font-medium text-muted">Longitude</label>
                  <input id="lng" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="77.6412"
                    className="h-9 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm" />
                </div>
                <Button type="button" variant="outline" size="icon" onClick={useMyLocation} disabled={locating} aria-label="Use my location">
                  <LocateFixed className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`} />
                </Button>
              </div>
              {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
              {result && (
                <div className="rounded-lg bg-accent-soft px-3 py-3 text-sm">
                  <p className="font-medium text-accent">Checked in successfully</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDistance(result.distance_meters)} away · business date {result.business_date}
                  </p>
                </div>
              )}
              <Button type="submit" variant="primary" className="w-full" disabled={busy || !outletId}>
                {busy ? "Checking in…" : "Check in"}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
