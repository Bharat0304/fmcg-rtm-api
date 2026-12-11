"use client";
import { Store } from "lucide-react";
import { useOutletList, useRepList } from "@/hooks/use-api";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";
import { titleCase } from "@/lib/utils";

export default function Page() {
  const outlets = useOutletList();
  const reps = useRepList();
  const repName = new Map((reps.data?.reps ?? []).map((r) => [r.id, r.name]));

  return (
    <>
      <PageHeader title="Outlets" description="Retail outlets, beat assignment and credit position." />
      <Card>
        <CardHeader title="All outlets" description={`${outlets.data?.outlets.length ?? 0} records`} />
        {outlets.isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : outlets.isError ? (
          <EmptyState icon={<Store className="h-5 w-5" />} title="Could not load outlets" description="The API request failed." />
        ) : !outlets.data?.outlets.length ? (
          <EmptyState icon={<Store className="h-5 w-5" />} title="No outlets" description="No outlets exist yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Outlet</th>
                  <th className="px-3 py-3 font-medium">Beat</th>
                  <th className="px-3 py-3 font-medium">Sales rep</th>
                  <th className="px-3 py-3 font-medium">Location</th>
                  <th className="px-3 py-3 text-right font-medium">Credit limit</th>
                  <th className="px-3 py-3 text-right font-medium">Current due</th>
                  <th className="px-5 py-3 text-right font-medium">Utilisation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {outlets.data.outlets.map((o) => {
                  const limit = Number(o.credit_limit);
                  const due = Number(o.current_due);
                  const pct = limit > 0 ? Math.min(100, Math.round((due / limit) * 100)) : 0;
                  return (
                    <tr key={o.id} className="hover:bg-subtle/50">
                      <td className="px-5 py-3 font-medium">{o.name}</td>
                      <td className="px-3 py-3 text-muted">
                        {o.beat.name}
                        <span className="block text-[11px] text-faint">{titleCase(o.beat.day_of_week)}</span>
                      </td>
                      <td className="px-3 py-3 text-muted">{repName.get(o.beat.sales_rep_id) ?? "—"}</td>
                      <td className="px-3 py-3 font-mono text-xs text-faint">{o.lat.toFixed(4)}, {o.lng.toFixed(4)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">₹{o.credit_limit}</td>
                      <td className="px-3 py-3 text-right tabular-nums">₹{o.current_due}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge tone={pct >= 90 ? "danger" : pct >= 70 ? "warn" : "neutral"}>{pct}%</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
