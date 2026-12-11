"use client";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle, CircleSlash, RefreshCw, Route, Store, UserPlus } from "lucide-react";
import { useBeatPlan, useDistributorList, useHealth, useOutletList, useVisitList } from "@/hooks/use-api";
import { useReps } from "@/lib/rep-context";
import { ApiError } from "@/lib/api-client";
import { cn, titleCase, todayInBusinessTz } from "@/lib/utils";
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";

function DistributorCard() {
  const { data, isLoading } = useDistributorList();
  const d = data?.distributors[0];
  return (
    <Card>
      <CardHeader title="Distributor" />
      <div className="px-5 py-4">
        {isLoading ? <Skeleton className="h-5 w-32" /> : d ? (
          <>
            <p className="text-sm font-medium">{d.name}</p>
            <p className="mt-0.5 font-mono text-xs text-faint">{d.region_code}</p>
          </>
        ) : <p className="text-sm text-muted">No distributor configured.</p>}
      </div>
    </Card>
  );
}

function RecentVisitsCard({ repId }: { repId: string | null }) {
  const visits = useVisitList(repId ? { sales_rep_id: repId } : undefined);
  const outlets = useOutletList();
  const outletName = new Map((outlets.data?.outlets ?? []).map((o) => [o.id, o.name]));
  const recent = (visits.data?.visits ?? []).slice(0, 5);

  return (
    <Card>
      <CardHeader title="Recent check-ins" description={repId ? "This rep" : "All reps"} />
      {visits.isLoading ? (
        <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8" />)}</div>
      ) : recent.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">No check-ins recorded yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {recent.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm">{outletName.get(v.outlet_id) ?? "Outlet"}</p>
                <p className="text-[11px] text-faint">{v.business_date} · {v.distance_meters.toFixed(0)}m</p>
              </div>
              <span className="shrink-0 text-[11px] text-faint">
                {new Date(v.checked_in_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Kpi({ label, value, hint, loading }: { label: string; value: string; hint?: string; loading: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      {loading ? <Skeleton className="mt-2 h-7 w-20" /> : <p className="mt-1.5 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>}
      {hint && !loading && <p className="mt-1 truncate text-xs text-faint">{hint}</p>}
    </Card>
  );
}

function HealthCard() {
  const { data, isLoading, error } = useHealth();
  const up = data?.database === "up" && data.status === "ok";
  return (
    <Card>
      <CardHeader title="System status" description="Live from /health" />
      <div className="flex items-center justify-between px-5 py-4">
        {isLoading ? <Skeleton className="h-5 w-32" /> : (
          <>
            <div className="flex items-center gap-2 text-sm">
              <span className={cn("h-2 w-2 rounded-full", up ? "bg-accent" : "bg-danger")} />
              {error ? "API unreachable" : up ? "API & database online" : "Database unreachable"}
            </div>
            <Badge tone={up ? "success" : "danger"}>{up ? "Healthy" : "Degraded"}</Badge>
          </>
        )}
      </div>
    </Card>
  );
}

export function DashboardView() {
  const { activeRepId, ready } = useReps();
  const date = todayInBusinessTz();
  const q = useBeatPlan(activeRepId, date);
  const plan = q.data;
  const total = plan?.outlets.length ?? 0;
  const visited = plan?.outlets.filter((o) => o.visited_today).length ?? 0;
  const pct = total ? Math.round((visited / total) * 100) : 0;
  const loading = !ready || q.isLoading;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {ready && !activeRepId ? (
          <Card><EmptyState icon={<UserPlus className="h-5 w-5" />} title="Select a sales rep to begin"
            description="Use the rep selector in the top bar to add a rep by ID. Their live beat plan and visit progress will appear here." /></Card>
        ) : q.isError ? (
          <Card><EmptyState icon={<AlertTriangle className="h-5 w-5" />} title="Couldn’t load today’s beat"
            description={q.error instanceof ApiError ? q.error.message : "Unexpected error."}
            action={<Button onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Retry</Button>} /></Card>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Kpi loading={loading} label="Today’s beat" value={plan?.beat ? plan.beat.name.replace(/ Beat$/, "") : "None"} hint={plan ? titleCase(plan.day_of_week) : undefined} />
              <Kpi loading={loading} label="Outlets on beat" value={String(total)} />
              <Kpi loading={loading} label="Visited today" value={String(visited)} hint={total ? `${total - visited} pending` : undefined} />
              <Kpi loading={loading} label="Completion" value={`${pct}%`} />
            </div>

            <Card>
              <CardHeader title="Today’s beat progress" description={plan?.beat ? `${plan.rep.name} · ${plan.beat.name}` : plan ? `${plan.rep.name} · ${titleCase(plan.day_of_week)}` : undefined}
                action={<Link href="/beat-planner" className="text-xs font-medium text-accent hover:underline">Open planner</Link>} />
              {loading ? (
                <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
              ) : !plan?.beat ? (
                <EmptyState icon={<CircleSlash className="h-5 w-5" />} title="No beat assigned today" description={`${plan?.rep.name ?? "This rep"} has no beat scheduled for ${plan ? titleCase(plan.day_of_week) : "today"}.`} />
              ) : (
                <div className="p-5">
                  <div className="mb-1.5 flex justify-between text-xs text-muted"><span>{visited} of {total} outlets visited</span><span className="tabular-nums">{pct}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Beat completion">
                    <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <ul className="mt-5 divide-y divide-line">
                    {plan.outlets.map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-muted"><Store className="h-4 w-4" /></div>
                          <div className="min-w-0"><p className="truncate text-sm font-medium">{o.name}</p>
                            <p className="font-mono text-xs text-faint">{o.lat.toFixed(4)}, {o.lng.toFixed(4)}</p></div>
                        </div>
                        {o.visited_today
                          ? <Badge tone="success"><CheckCircle2 className="h-3 w-3" />Visited</Badge>
                          : <Badge><Circle className="h-3 w-3" />Pending</Badge>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </>
        )}
      </div>

      <div className="space-y-6">
        <HealthCard />
        <DistributorCard />
        <RecentVisitsCard repId={activeRepId} />
      </div>
    </div>
  );
}
