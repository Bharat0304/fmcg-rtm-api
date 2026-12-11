"use client";
import { Package } from "lucide-react";
import { useProductList } from "@/hooks/use-api";
import { PageHeader } from "@/components/layout/page-header";
import { Badge, Card, CardHeader, EmptyState, Skeleton } from "@/components/ui/primitives";

const LOW_STOCK = 10;

export default function Page() {
  const products = useProductList();

  return (
    <>
      <PageHeader title="Products" description="SKU catalogue, pricing and live stock." />
      <Card>
        <CardHeader title="All products" description={`${products.data?.products.length ?? 0} SKUs`} />
        {products.isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : products.isError ? (
          <EmptyState icon={<Package className="h-5 w-5" />} title="Could not load products" description="The API request failed." />
        ) : !products.data?.products.length ? (
          <EmptyState icon={<Package className="h-5 w-5" />} title="No products" description="No products exist yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">SKU</th>
                  <th className="px-3 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 text-right font-medium">Unit price</th>
                  <th className="px-3 py-3 text-right font-medium">Stock</th>
                  <th className="px-5 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.data.products.map((p) => (
                  <tr key={p.id} className="hover:bg-subtle/50">
                    <td className="px-5 py-3 font-mono text-xs">{p.sku_code}</td>
                    <td className="px-3 py-3 font-medium">{p.name}</td>
                    <td className="px-3 py-3 text-right tabular-nums">₹{p.unit_price}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{p.stock_qty}</td>
                    <td className="px-5 py-3 text-right">
                      {p.stock_qty === 0
                        ? <Badge tone="danger">Out of stock</Badge>
                        : p.stock_qty <= LOW_STOCK
                          ? <Badge tone="warn">Low stock</Badge>
                          : <Badge tone="success">In stock</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
