import { env } from "../../config/env";
import { businessDateForInstant } from "../../common/businessDate";
import { AppError, forbidden, notFound } from "../../common/errors";
import { Prisma } from "../../generated/prisma/client";
import { OrderStatus } from "../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import {
  findOutletById,
  findSalesRepById,
} from "../../repositories/reference.repository";
import type { CreateOrderBody, ListOrdersQuery } from "./order.schema";
import * as repo from "./order.repository";
import type { OrderWithItems } from "./order.repository";

function aggregateItems(items: CreateOrderBody["items"]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.sku_code, (quantities.get(item.sku_code) ?? 0) + item.qty);
  }
  return [...quantities.entries()]
    .map(([skuCode, qty]) => ({ skuCode, qty }))
    .sort((a, b) => (a.skuCode < b.skuCode ? -1 : a.skuCode > b.skuCode ? 1 : 0));
}

function payloadMatchesOrder(
  order: OrderWithItems,
  body: CreateOrderBody,
  items: { skuCode: string; qty: number }[],
): boolean {
  if (order.salesRepId !== body.sales_rep_id || order.outletId !== body.outlet_id) {
    return false;
  }
  if (order.items.length !== items.length) {
    return false;
  }
  const orderQuantities = new Map(order.items.map((i) => [i.skuCode, i.qty]));
  return items.every((item) => orderQuantities.get(item.skuCode) === item.qty);
}

export function formatOrder(order: OrderWithItems) {
  return {
    id: order.id,
    sales_rep_id: order.salesRepId,
    outlet_id: order.outletId,
    status: order.status,
    total_amount: order.totalAmount.toFixed(2),
    idempotency_key: order.idempotencyKey,
    created_at: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      product_id: item.productId,
      sku_code: item.skuCode,
      qty: item.qty,
      unit_price: item.unitPrice.toFixed(2),
      line_total: item.unitPrice.mul(item.qty).toFixed(2),
    })),
  };
}

export async function placeOrder(body: CreateOrderBody) {
  const rep = await findSalesRepById(body.sales_rep_id);
  if (!rep) {
    throw notFound("Sales representative not found");
  }

  const outlet = await findOutletById(body.outlet_id);
  if (!outlet) {
    throw notFound("Outlet not found");
  }

  if (outlet.beat.salesRepId !== rep.id) {
    throw forbidden(
      "Sales representative is not assigned to this outlet",
      "OUTLET_NOT_ASSIGNED",
    );
  }

  const items = aggregateItems(body.items);
  const businessDate = businessDateForInstant(new Date(), env.BUSINESS_TIMEZONE);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const checkIn = await repo.findCheckIn(tx, rep.id, outlet.id, businessDate);
      if (!checkIn) {
        throw new AppError(
          400,
          "CHECK_IN_REQUIRED",
          "No successful check-in found for this outlet on the current business date",
        );
      }

      const products = await repo.findProductsBySkuCodes(
        tx,
        items.map((item) => item.skuCode),
      );
      const productBySku = new Map(products.map((p) => [p.skuCode, p]));

      for (const item of items) {
        const product = productBySku.get(item.skuCode);
        if (!product) {
          throw notFound(`SKU not found: ${item.skuCode}`, "PRODUCT_NOT_FOUND");
        }
        if (product.distributorId !== rep.distributorId) {
          throw new AppError(
            403,
            "PRODUCT_NOT_IN_DISTRIBUTOR",
            `SKU ${item.skuCode} is not available for this distributor`,
          );
        }
      }

      let totalAmount = new Prisma.Decimal(0);
      const orderItems = items.map((item) => {
        const product = productBySku.get(item.skuCode)!;
        totalAmount = totalAmount.plus(product.unitPrice.mul(item.qty));
        return {
          productId: product.id,
          skuCode: product.skuCode,
          qty: item.qty,
          unitPrice: product.unitPrice,
        };
      });

      orderItems.sort((a, b) =>
        a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0,
      );

      const order = await repo.createOrderWithItems(tx, {
        outletId: outlet.id,
        salesRepId: rep.id,
        status: OrderStatus.CONFIRMED,
        totalAmount,
        idempotencyKey: body.idempotency_key ?? null,
        items: orderItems,
      });

      for (const item of orderItems) {
        const updated = await repo.deductStock(tx, item.productId, item.qty);
        if (updated === 0) {
          throw new AppError(
            400,
            "INSUFFICIENT_STOCK",
            `Insufficient stock for SKU ${item.skuCode}`,
          );
        }
      }

      const dueUpdated = await repo.applyOutletDue(tx, outlet.id, totalAmount);
      if (dueUpdated === 0) {
        throw new AppError(
          400,
          "CREDIT_LIMIT_EXCEEDED",
          "Order would exceed the outlet credit limit",
        );
      }

      return { order, replayed: false };
    });

    return { order: formatOrder(result.order), replayed: result.replayed };
  } catch (error) {
    if (
      body.idempotency_key &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await repo.findOrderByIdempotencyKey(body.idempotency_key);
      if (existing) {
        if (payloadMatchesOrder(existing, body, items)) {
          return { order: formatOrder(existing), replayed: true };
        }
        throw new AppError(
          409,
          "IDEMPOTENCY_KEY_REUSE",
          "Idempotency key was already used with a different request payload",
        );
      }
    }
    throw error;
  }
}

export async function listOrders(query: ListOrdersQuery) {
  const orders = await repo.findOrders({
    salesRepId: query.sales_rep_id,
    outletId: query.outlet_id,
  });
  return { orders: orders.map(formatOrder) };
}
