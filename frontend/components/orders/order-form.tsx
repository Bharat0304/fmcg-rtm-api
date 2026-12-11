"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Plus, ReceiptText, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { useBeatPlan, useProductList } from "@/hooks/use-api";
import { useReps } from "@/lib/rep-context";
import { todayInBusinessTz } from "@/lib/utils";
import type { Order } from "@/types/api";
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";

interface Row { sku_code: string; qty: string }

const newRow = (): Row => ({ sku_code: "", qty: "1" });

export function OrderForm() {
  const { activeRepId, ready } = useReps();
  const date = todayInBusinessTz();
  const plan = useBeatPlan(activeRepId, date);
  const products = useProductList();
  const queryClient = useQueryClient();

  const [outletId, setOutletId] = useState("");
  const [rows, setRows] = useState<Row[]>([newRow()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [idemKey, setIdemKey] = useState(() => crypto.randomUUID());

  const productBySku = new Map((products.data?.products ?? []).map((p) => [p.sku_code, p]));
  const checkedInOutlets = (plan.data?.outlets ?? []).filter((o) => o.visited_today);
  const selectedOutlet = checkedInOutlets.find((o) => o.id === outletId);

  const parsedRows = rows
    .filter((r) => r.sku_code)
    .map((r) => ({ sku_code: r.sku_code, qty: Number(r.qty) }));
  const total = parsedRows.reduce((sum, r) => {
    const price = Number(productBySku.get(r.sku_code)?.unit_price ?? 0);
    return sum + price * (Number.isFinite(r.qty) ? r.qty : 0);
  }, 0);

  function updateRow(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOrder(null);
    if (!activeRepId) return setError("Select a sales rep first.");
    if (!outletId) return setError("Select a checked-in outlet.");
    if (parsedRows.length === 0) return setError("Add at least one product.");
    if (parsedRows.some((r) => !Number.isInteger(r.qty) || r.qty <= 0)) {
      return setError("Every quantity must be a positive whole number.");
    }

    setBusy(true);
    try {
      const res = await api.createOrder({
        sales_rep_id: activeRepId,
        outlet_id: outletId,
        idempotency_key: idemKey,
        items: parsedRows,
      });
      setOrder(res.order);
      setRows([newRow()]);
      setIdemKey(crypto.randomUUID());
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["outlets"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    } catch (x) {
      setError(x instanceof ApiError ? x.message : "Order failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;
  if (!activeRepId) {
    return (
      <Card><EmptyState icon={<ReceiptText className="h-5 w-5" />} title="Select a sales rep" description="Choose a rep in the top bar to place an order." /></Card>
    );
  }

  return (
    <Card>
      <CardHeader title="Place order" description="Only outlets checked in today can receive orders."
        action={selectedOutlet ? <Badge tone="success">{selectedOutlet.name}</Badge> : undefined} />
      {plan.isLoading ? (
        <div className="p-5"><Skeleton className="h-32" /></div>
      ) : checkedInOutlets.length === 0 ? (
        <EmptyState icon={<ReceiptText className="h-5 w-5" />} title="No checked-in outlets today"
          description="Check in to an outlet first — orders require a same-day visit." />
      ) : (
        <form onSubmit={submit} className="space-y-4 p-5">
          <div>
            <label htmlFor="order-outlet" className="mb-1 block text-xs font-medium text-muted">Outlet</label>
            <select id="order-outlet" value={outletId} onChange={(e) => setOutletId(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm">
              <option value="">Select outlet…</option>
              {checkedInOutlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted">Items</p>
            {rows.map((row, i) => {
              const product = productBySku.get(row.sku_code);
              return (
                <div key={i} className="flex items-center gap-2">
                  <select value={row.sku_code} onChange={(e) => updateRow(i, { sku_code: e.target.value })}
                    className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-sm" aria-label={`SKU ${i + 1}`}>
                    <option value="">Select SKU…</option>
                    {(products.data?.products ?? []).map((p) => (
                      <option key={p.id} value={p.sku_code}>
                        {p.sku_code} — ₹{p.unit_price} ({p.stock_qty} in stock)
                      </option>
                    ))}
                  </select>
                  <input type="number" min={1} step={1} value={row.qty}
                    onChange={(e) => updateRow(i, { qty: e.target.value })}
                    className="h-9 w-20 rounded-lg border border-line bg-surface px-3 text-sm" aria-label={`Quantity ${i + 1}`} />
                  <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                    className="rounded-md p-2 text-faint hover:bg-subtle hover:text-danger cursor-pointer" aria-label="Remove item">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
            <Button type="button" variant="ghost" size="sm" onClick={() => setRows((rs) => [...rs, newRow()])}>
              <Plus className="h-4 w-4" /> Add item
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="text-sm text-muted">Estimated total</span>
            <span className="text-lg font-semibold tabular-nums">₹{total.toFixed(2)}</span>
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              <AlertTriangle className="h-4 w-4 shrink-0" />{error}
            </p>
          )}
          {order && (
            <div className="rounded-lg bg-accent-soft px-3 py-3 text-sm">
              <p className="font-medium text-accent">Order confirmed · ₹{order.total_amount}</p>
              <p className="mt-1 font-mono text-xs text-muted">{order.id}</p>
            </div>
          )}

          <Button type="submit" variant="primary" className="w-full" disabled={busy || !outletId}>
            {busy ? "Placing order…" : "Place order"}
          </Button>
        </form>
      )}
    </Card>
  );
}
