import { Prisma } from "../../generated/prisma/client";
import { OrderStatus } from "../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";

export type Tx = Prisma.TransactionClient;
export type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export interface NewOrderItem {
  productId: string;
  skuCode: string;
  qty: number;
  unitPrice: Prisma.Decimal;
}

export function findCheckIn(
  tx: Tx,
  salesRepId: string,
  outletId: string,
  businessDate: Date,
) {
  return tx.visit.findFirst({
    where: { salesRepId, outletId, businessDate },
    select: { id: true },
  });
}

export function findProductsBySkuCodes(tx: Tx, skuCodes: string[]) {
  return tx.product.findMany({
    where: { skuCode: { in: skuCodes } },
    select: { id: true, skuCode: true, unitPrice: true, distributorId: true },
  });
}

export function createOrderWithItems(
  tx: Tx,
  data: {
    outletId: string;
    salesRepId: string;
    status: OrderStatus;
    totalAmount: Prisma.Decimal;
    idempotencyKey: string | null;
    items: NewOrderItem[];
  },
) {
  return tx.order.create({
    data: {
      outletId: data.outletId,
      salesRepId: data.salesRepId,
      status: data.status,
      totalAmount: data.totalAmount,
      idempotencyKey: data.idempotencyKey,
      items: {
        create: data.items.map((item) => ({
          productId: item.productId,
          skuCode: item.skuCode,
          qty: item.qty,
          unitPrice: item.unitPrice,
        })),
      },
    },
    include: { items: true },
  });
}

export async function deductStock(tx: Tx, productId: string, qty: number): Promise<number> {
  const result = await tx.product.updateMany({
    where: { id: productId, stockQty: { gte: qty } },
    data: { stockQty: { decrement: qty } },
  });
  return result.count;
}

export function applyOutletDue(tx: Tx, outletId: string, amount: Prisma.Decimal): Promise<number> {
  return tx.$executeRaw(Prisma.sql`
    UPDATE outlets
    SET current_due = current_due + ${amount}
    WHERE id = ${outletId}::uuid
      AND current_due + ${amount} <= credit_limit
  `);
}

export function findOrders(filters: { salesRepId?: string; outletId?: string }) {
  return prisma.order.findMany({
    where: {
      ...(filters.salesRepId ? { salesRepId: filters.salesRepId } : {}),
      ...(filters.outletId ? { outletId: filters.outletId } : {}),
    },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export function findOrderByIdempotencyKey(key: string) {
  return prisma.order.findUnique({
    where: { idempotencyKey: key },
    include: { items: true },
  });
}
