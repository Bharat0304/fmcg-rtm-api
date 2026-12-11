"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle, LocateFixed, MapPin, Route } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { useBeatPlan } from "@/hooks/use-api";
import { useReps } from "@/lib/rep-context";
import { formatDistance, formatLongDate, titleCase, todayInBusinessTz } from "@/lib/utils";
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

export function BeatPlannerView() {
  const { activeRepId, ready } = useReps();
  const date = todayInBusinessTz();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | undefined>();
  const [locating, setLocating] = useState(false);
  const plan = useBeatPlan(activeRepId, date, coords);

  async function locate() {
    setLocating(true);
    try {
      setCoords(await getPosition());
    } catch {
      setCoords(undefined);
    } finally {
      setLocating(false);
    }
  }

  const outlets = plan.data?.outlets ?? [];
  const visited = outlets.filter((o) => o.visited_today).length;

  return (
    <>
      <PageHeader title="Beat Planner" description={formatLongDate()}
        action={
          <Button variant="outline" size="sm" onClick={locate} disabled={locating}>
            <LocateFixed className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`} />
            {coords ? "Re-locate" : "Sort by my location"}
          </Button>
        } />
      {!ready || plan.isLoading ? (
        <Card className="p-5"><Skeleton className="h-48" /></Card>
      ) : !activeRepId ? (
        <Card><EmptyState icon={<Route className="h-5 w-5" />} title="Select a sales rep" description="Choose a rep in the top bar to see today's route." /></Card>
      ) : plan.isError ? (
        <Card><EmptyState icon={<AlertTriangle className="h-5 w-5" />} title="Could not load beat plan" description={plan.error instanceof ApiError ? plan.error.message : "Unexpected error."} /></Card>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="p-4"><p className="text-xs font-medium text-muted">Rep</p><p className="mt-1.5 truncate text-lg font-semibold">{plan.data?.rep.name}</p></Card>
            <Card className="p-4"><p className="text-xs font-medium text-muted">Beat</p><p className="mt-1.5 truncate text-lg font-semibold">{plan.data?.beat?.name ?? "None"}</p></Card>
            <Card className="p-4"><p className="text-xs font-medium text-muted">Day</p><p className="mt-1.5 text-lg font-semibold">{titleCase(plan.data?.day_of_week ?? "")}</p></Card>
            <Card className="p-4"><p className="text-xs font-medium text-muted">Progress</p><p className="mt-1.5 text-lg font-semibold tabular-nums">{visited}/{outlets.length}</p></Card>
          </div>

          <Card>
            <CardHeader title="Route" description={coords ? "Sorted nearest → farthest from your location" : "Sorted by outlet ID — enable location for distance order"}
              action={<Link href="/check-in" className="text-xs font-medium text-accent hover:underline">Go to check-in</Link>} />
            {!plan.data?.beat ? (
              <EmptyState icon={<Circle className="h-5 w-5" />} title="No beat assigned today" description={`${plan.data?.rep.name} has no beat on ${titleCase(plan.data?.day_of_week ?? "")}d.`} />
            ) : (
              <ol className="divide-y divide-line">
                {outlets.map((o, i) => (
                  <li key={o.id} className="flex items-center gap-4 px-5 py-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-subtle text-xs font-semibold text-muted tabular-nums">{i + 1}</span>
                    <MapPin className="h-4 w-4 shrink-0 text-faint" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{o.name}</p>
                      <p className="font-mono text-xs text-faint">{o.lat.toFixed(4)}, {o.lng.toFixed(4)}</p>
                    </div>
                    {o.distance_meters !== null && <span className="shrink-0 text-xs tabular-nums text-muted">{formatDistance(o.distance_meters)}</span>}
                    {o.visited_today
                      ? <Badge tone="success"><CheckCircle2 className="h-3 w-3" />Visited</Badge>
                      : <Badge>Pending</Badge>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </>
      )}
    </>
  );
}
