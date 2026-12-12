import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app";
import { env } from "../../src/config/env";
import { prisma } from "../../src/lib/prisma";
import { businessDateForInstant } from "../../src/common/businessDate";

const IDS = {
  dist: "e2000000-0000-4000-8000-000000000001",
  distForeign: "e2000000-0000-4000-8000-000000000002",
  rep: "e2000000-0000-4000-8000-000000000003",
  repOther: "e2000000-0000-4000-8000-000000000004",
  beat: "e2000000-0000-4000-8000-000000000005",
  beatOther: "e2000000-0000-4000-8000-000000000006",
  oMain: "e2000000-0000-4000-8000-000000000011",
  oNoCheckin: "e2000000-0000-4000-8000-000000000012",
  oYesterday: "e2000000-0000-4000-8000-000000000013",
  oCredit: "e2000000-0000-4000-8000-000000000014",
  oExact: "e2000000-0000-4000-8000-000000000015",
  oStock: "e2000000-0000-4000-8000-000000000016",
  oCreditConc: "e2000000-0000-4000-8000-000000000017",
  oOther: "e2000000-0000-4000-8000-000000000018",
  oPartial: "e2000000-0000-4000-8000-000000000019",
  pTea: "e2000000-0000-4000-8000-000000000021",
  pRice: "e2000000-0000-4000-8000-000000000022",
  pOil: "e2000000-0000-4000-8000-000000000023",
  pLow: "e2000000-0000-4000-8000-000000000024",
  pA: "e2000000-0000-4000-8000-000000000025",
  pB: "e2000000-0000-4000-8000-000000000026",
  pForeign: "e2000000-0000-4000-8000-000000000027",
};

const OUTLET_IDS = [
  IDS.oMain, IDS.oNoCheckin, IDS.oYesterday, IDS.oCredit, IDS.oExact,
  IDS.oStock, IDS.oCreditConc, IDS.oOther, IDS.oPartial,
];

const URL = "/api/v1/orders";

function businessDate(offsetDays = 0): Date {
  return new Date(
    businessDateForInstant(new Date(), env.BUSINESS_TIMEZONE).getTime() +
      offsetDays * 86_400_000,
  );
}

async function stockOf(productId: string): Promise<number> {
  const p = await prisma.product.findUniqueOrThrow({
    where: { id: productId },
    select: { stockQty: true },
  });
  return p.stockQty;
}

async function dueOf(outletId: string): Promise<number> {
  const o = await prisma.outlet.findUniqueOrThrow({
    where: { id: outletId },
    select: { currentDue: true },
  });
  return Number(o.currentDue);
}

async function orderCountForOutlet(outletId: string): Promise<number> {
  return prisma.order.count({ where: { outletId } });
}

beforeAll(async () => {
  await prisma.distributor.createMany({
    data: [
      { id: IDS.dist, name: "Order Test Dist", regionCode: "TEST" },
      { id: IDS.distForeign, name: "Foreign Dist", regionCode: "TEST" },
    ],
  });
  await prisma.salesRep.createMany({
    data: [
      { id: IDS.rep, name: "Order Rep", phone: "+910000000010", distributorId: IDS.dist },
      { id: IDS.repOther, name: "Other Rep", phone: "+910000000011", distributorId: IDS.dist },
    ],
  });
  await prisma.beat.createMany({
    data: [
      { id: IDS.beat, name: "Order Beat", salesRepId: IDS.rep, dayOfWeek: "MONDAY" },
      { id: IDS.beatOther, name: "Other Beat", salesRepId: IDS.repOther, dayOfWeek: "MONDAY" },
    ],
  });

  const mkOutlet = (id: string, name: string, beatId: string, creditLimit: number, currentDue = 0) => ({
    id, name, beatId, lat: 12.97, lng: 77.59, creditLimit, currentDue,
  });

  await prisma.outlet.createMany({
    data: [
      mkOutlet(IDS.oMain, "Main", IDS.beat, 100000),
      mkOutlet(IDS.oNoCheckin, "No Checkin", IDS.beat, 100000),
      mkOutlet(IDS.oYesterday, "Yesterday", IDS.beat, 100000),
      mkOutlet(IDS.oCredit, "Credit Fail", IDS.beat, 100, 50),
      mkOutlet(IDS.oExact, "Exact Limit", IDS.beat, 1000, 900),
      mkOutlet(IDS.oStock, "Stock Race", IDS.beat, 100000),
      mkOutlet(IDS.oCreditConc, "Credit Race", IDS.beat, 150),
      mkOutlet(IDS.oOther, "Other Rep Outlet", IDS.beatOther, 100000),
      mkOutlet(IDS.oPartial, "Partial", IDS.beat, 100000),
    ],
  });

  await prisma.product.createMany({
    data: [
      { id: IDS.pTea, distributorId: IDS.dist, skuCode: "T-TEA", name: "Tea", unitPrice: 100, stockQty: 1000 },
      { id: IDS.pRice, distributorId: IDS.dist, skuCode: "T-RICE", name: "Rice", unitPrice: 50, stockQty: 1000 },
      { id: IDS.pOil, distributorId: IDS.dist, skuCode: "T-OIL", name: "Oil", unitPrice: 200, stockQty: 1000 },
      { id: IDS.pLow, distributorId: IDS.dist, skuCode: "T-LOW", name: "Low Stock", unitPrice: 10, stockQty: 4 },
      { id: IDS.pA, distributorId: IDS.dist, skuCode: "T-PA", name: "Product A", unitPrice: 25, stockQty: 10 },
      { id: IDS.pB, distributorId: IDS.dist, skuCode: "T-PB", name: "Product B", unitPrice: 30, stockQty: 1 },
      { id: IDS.pForeign, distributorId: IDS.distForeign, skuCode: "F-SKU", name: "Foreign", unitPrice: 10, stockQty: 100 },
    ],
  });

  const today = businessDate(0);
  const yesterday = businessDate(-1);
  const checkinOutlets = [
    IDS.oMain, IDS.oCredit, IDS.oExact, IDS.oStock, IDS.oCreditConc, IDS.oPartial,
  ];
  await prisma.visit.createMany({
    data: checkinOutlets.map((outletId) => ({
      salesRepId: IDS.rep,
      outletId,
      lat: 12.97,
      lng: 77.59,
      distanceMeters: 0,
      businessDate: today,
    })),
  });
  await prisma.visit.create({
    data: {
      salesRepId: IDS.rep,
      outletId: IDS.oYesterday,
      lat: 12.97,
      lng: 77.59,
      distanceMeters: 0,
      businessDate: yesterday,
    },
  });
});

afterAll(async () => {
  const orders = await prisma.order.findMany({
    where: { outletId: { in: OUTLET_IDS } },
    select: { id: true },
  });
  await prisma.orderItem.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } });
  await prisma.order.deleteMany({ where: { outletId: { in: OUTLET_IDS } } });
  await prisma.visit.deleteMany({ where: { salesRepId: { in: [IDS.rep, IDS.repOther] } } });
  await prisma.outlet.deleteMany({ where: { id: { in: OUTLET_IDS } } });
  await prisma.product.deleteMany({
    where: { id: { in: [IDS.pTea, IDS.pRice, IDS.pOil, IDS.pLow, IDS.pA, IDS.pB, IDS.pForeign] } },
  });
  await prisma.beat.deleteMany({ where: { id: { in: [IDS.beat, IDS.beatOther] } } });
  await prisma.salesRep.deleteMany({ where: { id: { in: [IDS.rep, IDS.repOther] } } });
  await prisma.distributor.deleteMany({ where: { id: { in: [IDS.dist, IDS.distForeign] } } });
  await prisma.$disconnect();
});

function orderBody(outletId: string, items: { sku_code: string; qty: number }[], extra: Record<string, unknown> = {}) {
  return { sales_rep_id: IDS.rep, outlet_id: outletId, items, ...extra };
}

describe("POST /api/v1/orders", () => {
  it("creates a single-item order and updates stock and due", async () => {
    const stockBefore = await stockOf(IDS.pTea);
    const dueBefore = await dueOf(IDS.oMain);

    const res = await request(app).post(URL).send(orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 2 }]));

    expect(res.status).toBe(201);
    expect(res.body.order.status).toBe("CONFIRMED");
    expect(res.body.order.total_amount).toBe("200.00");
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.items[0].sku_code).toBe("T-TEA");
    expect(res.body.order.items[0].qty).toBe(2);
    expect(res.body.order.items[0].unit_price).toBe("100.00");
    expect(res.body.order.items[0].line_total).toBe("200.00");

    expect(await stockOf(IDS.pTea)).toBe(stockBefore - 2);
    expect(await dueOf(IDS.oMain)).toBeCloseTo(dueBefore + 200, 2);
  });

  it("creates a multi-item order with correct total", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oMain, [
        { sku_code: "T-TEA", qty: 1 },
        { sku_code: "T-RICE", qty: 2 },
        { sku_code: "T-OIL", qty: 1 },
      ]),
    );

    expect(res.status).toBe(201);
    expect(res.body.order.items).toHaveLength(3);
    expect(res.body.order.total_amount).toBe("400.00");
  });

  it("aggregates duplicate SKUs into a single order line", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oMain, [
        { sku_code: "T-TEA", qty: 2 },
        { sku_code: "T-TEA", qty: 3 },
      ]),
    );

    expect(res.status).toBe(201);
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.items[0].qty).toBe(5);
    expect(res.body.order.total_amount).toBe("500.00");
  });

  it("persists the product price snapshot on order items", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oMain, [{ sku_code: "T-RICE", qty: 1 }]),
    );
    expect(res.status).toBe(201);
    const item = await prisma.orderItem.findFirstOrThrow({
      where: { orderId: res.body.order.id },
    });
    expect(item.unitPrice.toString()).toBe("50");

    await prisma.product.update({ where: { id: IDS.pRice }, data: { unitPrice: 999 } });
    const after = await prisma.orderItem.findUniqueOrThrow({ where: { id: item.id } });
    expect(after.unitPrice.toString()).toBe("50");
    await prisma.product.update({ where: { id: IDS.pRice }, data: { unitPrice: 50 } });
  });

  it("returns 404 for unknown rep, outlet and product", async () => {
    const missing = "e2000000-0000-4000-8000-00000000ffff";

    let res = await request(app).post(URL).send({
      ...orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 1 }]),
      sales_rep_id: missing,
    });
    expect(res.status).toBe(404);

    res = await request(app).post(URL).send(orderBody(missing, [{ sku_code: "T-TEA", qty: 1 }]));
    expect(res.status).toBe(404);

    res = await request(app).post(URL).send(orderBody(IDS.oMain, [{ sku_code: "NOPE", qty: 1 }]));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("PRODUCT_NOT_FOUND");
  });

  it("rejects a product from another distributor", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oMain, [{ sku_code: "F-SKU", qty: 1 }]),
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("PRODUCT_NOT_IN_DISTRIBUTOR");
  });

  it("returns 403 when the outlet belongs to another rep", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oOther, [{ sku_code: "T-TEA", qty: 1 }]),
    );
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("OUTLET_NOT_ASSIGNED");
  });

  it("returns 400 when there is no check-in today", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oNoCheckin, [{ sku_code: "T-TEA", qty: 1 }]),
    );
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("CHECK_IN_REQUIRED");
  });

  it("returns 400 when the only check-in was on a previous business date", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oYesterday, [{ sku_code: "T-TEA", qty: 1 }]),
    );
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("CHECK_IN_REQUIRED");
  });

  it("rejects insufficient stock with no partial changes", async () => {
    const stockA = await stockOf(IDS.pA);
    const stockB = await stockOf(IDS.pB);
    const dueBefore = await dueOf(IDS.oPartial);
    const ordersBefore = await orderCountForOutlet(IDS.oPartial);

    const res = await request(app).post(URL).send(
      orderBody(IDS.oPartial, [
        { sku_code: "T-PA", qty: 5 },
        { sku_code: "T-PB", qty: 5 },
      ]),
    );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(await stockOf(IDS.pA)).toBe(stockA);
    expect(await stockOf(IDS.pB)).toBe(stockB);
    expect(await dueOf(IDS.oPartial)).toBe(dueBefore);
    expect(await orderCountForOutlet(IDS.oPartial)).toBe(ordersBefore);
  });

  it("rejects credit-limit excess with no partial changes", async () => {
    const stockBefore = await stockOf(IDS.pTea);
    const dueBefore = await dueOf(IDS.oCredit);
    const ordersBefore = await orderCountForOutlet(IDS.oCredit);

    const res = await request(app).post(URL).send(
      orderBody(IDS.oCredit, [{ sku_code: "T-TEA", qty: 1 }]),
    );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("CREDIT_LIMIT_EXCEEDED");
    expect(await stockOf(IDS.pTea)).toBe(stockBefore);
    expect(await dueOf(IDS.oCredit)).toBe(dueBefore);
    expect(await orderCountForOutlet(IDS.oCredit)).toBe(ordersBefore);
  });

  it("accepts an order that reaches exactly the credit limit", async () => {
    const res = await request(app).post(URL).send(
      orderBody(IDS.oExact, [{ sku_code: "T-TEA", qty: 1 }]),
    );

    expect(res.status).toBe(201);
    expect(res.body.order.total_amount).toBe("100.00");
    expect(await dueOf(IDS.oExact)).toBeCloseTo(1000, 2);
  });

  it.each([
    { items: [] },
    { items: [{ sku_code: "T-TEA", qty: 0 }] },
    { items: [{ sku_code: "T-TEA", qty: -1 }] },
    { items: [{ sku_code: "T-TEA", qty: 1.5 }] },
    { items: [{ sku_code: "", qty: 1 }] },
    { items: [{ sku_code: "T-TEA", qty: 1 }], unit_price: 1 },
    { items: [{ sku_code: "T-TEA", qty: 1, price: 5 }] },
  ])("returns 400 for invalid body %j", async (extra) => {
    const body = { sales_rep_id: IDS.rep, outlet_id: IDS.oMain, ...extra };
    const res = await request(app).post(URL).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns the same order for a repeated idempotency key", async () => {
    const body = orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 1 }], {
      idempotency_key: "order-test-key-1",
    });

    const first = await request(app).post(URL).send(body);
    expect(first.status).toBe(201);

    const second = await request(app).post(URL).send(body);
    expect(second.status).toBe(200);
    expect(second.body.order.id).toBe(first.body.order.id);

    const count = await prisma.order.count({
      where: { idempotencyKey: "order-test-key-1" },
    });
    expect(count).toBe(1);
  });

  it("prevents concurrent orders from overselling stock", async () => {
    const body = orderBody(IDS.oStock, [{ sku_code: "T-LOW", qty: 3 }]);

    const [r1, r2] = await Promise.all([
      request(app).post(URL).send(body),
      request(app).post(URL).send(body),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([201, 400]);
    const loser = r1.status === 400 ? r1 : r2;
    expect(loser.body.error.code).toBe("INSUFFICIENT_STOCK");
    expect(await stockOf(IDS.pLow)).toBe(1);
    expect(await orderCountForOutlet(IDS.oStock)).toBe(1);
  });

  it("prevents concurrent orders from exceeding the credit limit", async () => {
    const body = orderBody(IDS.oCreditConc, [{ sku_code: "T-TEA", qty: 1 }]);

    const [r1, r2] = await Promise.all([
      request(app).post(URL).send(body),
      request(app).post(URL).send(body),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([201, 400]);
    const loser = r1.status === 400 ? r1 : r2;
    expect(loser.body.error.code).toBe("CREDIT_LIMIT_EXCEEDED");
    expect(await dueOf(IDS.oCreditConc)).toBeCloseTo(100, 2);
    expect(await orderCountForOutlet(IDS.oCreditConc)).toBe(1);
  });

  it("rejects reuse of an idempotency key with a different payload", async () => {
    const first = await request(app).post(URL).send(
      orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 1 }], {
        idempotency_key: "order-key-mismatch-1",
      }),
    );
    expect(first.status).toBe(201);

    const differentItems = await request(app).post(URL).send(
      orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 2 }], {
        idempotency_key: "order-key-mismatch-1",
      }),
    );
    expect(differentItems.status).toBe(409);
    expect(differentItems.body.error.code).toBe("IDEMPOTENCY_KEY_REUSE");

    const differentOutlet = await request(app).post(URL).send(
      orderBody(IDS.oStock, [{ sku_code: "T-TEA", qty: 1 }], {
        idempotency_key: "order-key-mismatch-1",
      }),
    );
    expect(differentOutlet.status).toBe(409);
    expect(differentOutlet.body.error.code).toBe("IDEMPOTENCY_KEY_REUSE");

    const count = await prisma.order.count({
      where: { idempotencyKey: "order-key-mismatch-1" },
    });
    expect(count).toBe(1);
  });

  it("creates exactly one order for concurrent requests with the same key", async () => {
    const body = orderBody(IDS.oMain, [{ sku_code: "T-TEA", qty: 1 }], {
      idempotency_key: "order-key-concurrent-1",
    });

    const [r1, r2] = await Promise.all([
      request(app).post(URL).send(body),
      request(app).post(URL).send(body),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([200, 201]);
    expect(r1.body.order.id).toBe(r2.body.order.id);

    const count = await prisma.order.count({
      where: { idempotencyKey: "order-key-concurrent-1" },
    });
    expect(count).toBe(1);
  });
});
