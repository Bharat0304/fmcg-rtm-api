"use client";
import { useState } from "react";
import { ReceiptText } from "lucide-react";
import { useOrderList, useOutletList, useRepList } from "@/hooks/use-api";
import { OrderForm } from "@/components/orders/order-form";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";

export default function Page() {
  const [repFilter, setRepFilter] = useState("");
  const orders = useOrderList(repFilter ? { sales_rep_id: repFilter } : undefined);
  const reps = useRepList();
  const outlets = useOutletList();
  const repName = new Map((reps.data?.reps ?? []).map((r) => [r.id, r.name]));
  const outletName = new Map((outlets.data?.outlets ?? []).map((o) => [o.id, o.name]));

  return (
    <>
      <PageHeader title="Orders" description="Order history across all reps and outlets."
        action={
          <select value={repFilter} onChange={(e) => setRepFilter(e.target.value)}
            className="h-9 rounded-lg border border-line bg-surface px-3 text-sm" aria-label="Filter by sales rep">
            <option value="">All reps</option>
            {(reps.data?.reps ?? []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        } />
      <OrderForm />
      <div className="mt-6">
      <Card>
        <CardHeader title="Recent orders" description="Newest first" />
        {orders.isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : orders.isError ? (
          <EmptyState icon={<ReceiptText className="h-5 w-5" />} title="Could not load orders" description="The API request failed." />
        ) : !orders.data?.orders.length ? (
          <EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No orders yet"
            description="Orders placed via POST /api/v1/orders will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Placed</th>
                  <th className="px-3 py-3 font-medium">Rep</th>
                  <th className="px-3 py-3 font-medium">Outlet</th>
                  <th className="px-3 py-3 font-medium">Items</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                  <th className="px-5 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.data.orders.map((o) => (
                  <tr key={o.id} className="hover:bg-subtle/50">
                    <td className="px-5 py-3 text-muted">{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="px-3 py-3">{repName.get(o.sales_rep_id) ?? <span className="font-mono text-xs text-faint">{o.sales_rep_id.slice(0, 8)}…</span>}</td>
                    <td className="px-3 py-3">{outletName.get(o.outlet_id) ?? <span className="font-mono text-xs text-faint">{o.outlet_id.slice(0, 8)}…</span>}</td>
                    <td className="px-3 py-3 text-muted">
                      {o.items.map((i) => `${i.sku_code} ×${i.qty}`).join(", ")}
                    </td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">₹{o.total_amount}</td>
                    <td className="px-5 py-3 text-right">
                      <Badge tone={o.status === "CONFIRMED" ? "success" : "danger"}>{o.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      </div>
    </>
  );
}
