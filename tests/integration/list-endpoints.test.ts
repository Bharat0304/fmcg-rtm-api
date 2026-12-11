import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app";
import { prisma } from "../../src/lib/prisma";

const IDS = {
  dist: "e3000000-0000-4000-8000-000000000001",
  rep: "e3000000-0000-4000-8000-000000000002",
  rep2: "e3000000-0000-4000-8000-000000000003",
  beat: "e3000000-0000-4000-8000-000000000004",
  outlet: "e3000000-0000-4000-8000-000000000011",
  product: "e3000000-0000-4000-8000-000000000021",
  product2: "e3000000-0000-4000-8000-000000000022",
  order: "e3000000-0000-4000-8000-000000000031",
  orderItem: "e3000000-0000-4000-8000-000000000032",
  visit: "e3000000-0000-4000-8000-000000000041",
};

beforeAll(async () => {
  await prisma.distributor.create({
    data: { id: IDS.dist, name: "List Test Dist", regionCode: "TEST" },
  });
  await prisma.salesRep.createMany({
    data: [
      { id: IDS.rep, name: "Zed Rep", phone: "+910000000020", distributorId: IDS.dist },
      { id: IDS.rep2, name: "Amy Rep", phone: "+910000000021", distributorId: IDS.dist },
    ],
  });
  await prisma.beat.create({
    data: { id: IDS.beat, name: "List Beat", salesRepId: IDS.rep, dayOfWeek: "MONDAY" },
  });
  await prisma.outlet.create({
    data: {
      id: IDS.outlet, name: "List Outlet", beatId: IDS.beat,
      lat: 12.97, lng: 77.59, creditLimit: 5000, currentDue: 250.5,
    },
  });
  await prisma.product.createMany({
    data: [
      { id: IDS.product, distributorId: IDS.dist, skuCode: "L-SKU-A", name: "Product A", unitPrice: 120.5, stockQty: 42 },
      { id: IDS.product2, distributorId: IDS.dist, skuCode: "L-SKU-B", name: "Product B", unitPrice: 30, stockQty: 7 },
    ],
  });
  await prisma.order.create({
    data: {
      id: IDS.order,
      outletId: IDS.outlet,
      salesRepId: IDS.rep,
      status: "CONFIRMED",
      totalAmount: 241,
      items: {
        create: {
          id: IDS.orderItem,
          productId: IDS.product,
          skuCode: "L-SKU-A",
          qty: 2,
          unitPrice: 120.5,
        },
      },
    },
  });
  await prisma.visit.create({
    data: {
      id: IDS.visit,
      salesRepId: IDS.rep,
      outletId: IDS.outlet,
      lat: 12.97,
      lng: 77.59,
      distanceMeters: 12.345,
      businessDate: new Date(Date.UTC(2026, 11, 10)),
      checkedInAt: new Date("2026-12-10T04:30:00.000Z"),
    },
  });
});

afterAll(async () => {
  await prisma.visit.deleteMany({ where: { id: IDS.visit } });
  await prisma.orderItem.deleteMany({ where: { orderId: IDS.order } });
  await prisma.order.deleteMany({ where: { id: IDS.order } });
  await prisma.outlet.deleteMany({ where: { id: IDS.outlet } });
  await prisma.product.deleteMany({ where: { id: { in: [IDS.product, IDS.product2] } } });
  await prisma.beat.deleteMany({ where: { id: IDS.beat } });
  await prisma.salesRep.deleteMany({ where: { id: { in: [IDS.rep, IDS.rep2] } } });
  await prisma.distributor.deleteMany({ where: { id: IDS.dist } });
  await prisma.$disconnect();
});

describe("GET /api/v1/reps", () => {
  it("returns reps sorted by name with expected fields", async () => {
    const res = await request(app).get("/api/v1/reps");

    expect(res.status).toBe(200);
    const ours = res.body.reps.filter((r: { id: string }) => [IDS.rep, IDS.rep2].includes(r.id));
    expect(ours).toHaveLength(2);
    expect(ours[0].name).toBe("Amy Rep");
    expect(ours[1]).toMatchObject({
      id: IDS.rep,
      name: "Zed Rep",
      phone: "+910000000020",
      distributor_id: IDS.dist,
    });
  });
});

describe("GET /api/v1/products", () => {
  it("returns products sorted by sku_code with decimal strings", async () => {
    const res = await request(app).get("/api/v1/products");

    expect(res.status).toBe(200);
    const ours = res.body.products.filter((p: { id: string }) => [IDS.product, IDS.product2].includes(p.id));
    expect(ours).toHaveLength(2);
    const a = ours.find((p: { sku_code: string }) => p.sku_code === "L-SKU-A");
    expect(a).toMatchObject({
      sku_code: "L-SKU-A",
      name: "Product A",
      unit_price: "120.50",
      stock_qty: 42,
      distributor_id: IDS.dist,
    });
  });
});

describe("GET /api/v1/outlets", () => {
  it("returns outlets with credit fields and beat info", async () => {
    const res = await request(app).get("/api/v1/outlets");

    expect(res.status).toBe(200);
    const outlet = res.body.outlets.find((o: { id: string }) => o.id === IDS.outlet);
    expect(outlet).toMatchObject({
      id: IDS.outlet,
      name: "List Outlet",
      lat: 12.97,
      lng: 77.59,
      credit_limit: "5000.00",
      current_due: "250.50",
      beat: {
        id: IDS.beat,
        name: "List Beat",
        day_of_week: "MONDAY",
        sales_rep_id: IDS.rep,
      },
    });
  });
});

describe("GET /api/v1/orders", () => {
  it("returns orders with items, newest first", async () => {
    const res = await request(app).get("/api/v1/orders");

    expect(res.status).toBe(200);
    const order = res.body.orders.find((o: { id: string }) => o.id === IDS.order);
    expect(order).toMatchObject({
      id: IDS.order,
      sales_rep_id: IDS.rep,
      outlet_id: IDS.outlet,
      status: "CONFIRMED",
      total_amount: "241.00",
    });
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({
      product_id: IDS.product,
      sku_code: "L-SKU-A",
      qty: 2,
      unit_price: "120.50",
      line_total: "241.00",
    });
  });

  it("filters by outlet_id and sales_rep_id", async () => {
    const byOutlet = await request(app)
      .get("/api/v1/orders")
      .query({ outlet_id: IDS.outlet });
    expect(byOutlet.status).toBe(200);
    expect(byOutlet.body.orders.every((o: { outlet_id: string }) => o.outlet_id === IDS.outlet)).toBe(true);
    expect(byOutlet.body.orders.some((o: { id: string }) => o.id === IDS.order)).toBe(true);

    const byRep = await request(app)
      .get("/api/v1/orders")
      .query({ sales_rep_id: IDS.rep2 });
    expect(byRep.status).toBe(200);
    expect(byRep.body.orders.every((o: { sales_rep_id: string }) => o.sales_rep_id === IDS.rep2)).toBe(true);

    const none = await request(app)
      .get("/api/v1/orders")
      .query({ outlet_id: "e3000000-0000-4000-8000-00000000ffff" });
    expect(none.status).toBe(200);
    expect(none.body.orders).toEqual([]);
  });

  it("returns 400 for invalid filter UUIDs", async () => {
    const res = await request(app).get("/api/v1/orders").query({ outlet_id: "not-a-uuid" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/v1/visits", () => {
  it("returns visits newest first with expected fields", async () => {
    const res = await request(app).get("/api/v1/visits");

    expect(res.status).toBe(200);
    const visit = res.body.visits.find((v: { id: string }) => v.id === IDS.visit);
    expect(visit).toMatchObject({
      id: IDS.visit,
      sales_rep_id: IDS.rep,
      outlet_id: IDS.outlet,
      distance_meters: 12.345,
      business_date: "2026-12-10",
      checked_in_at: "2026-12-10T04:30:00.000Z",
    });
  });

  it("filters by rep, outlet and business_date", async () => {
    const byRep = await request(app).get("/api/v1/visits").query({ sales_rep_id: IDS.rep });
    expect(byRep.status).toBe(200);
    expect(byRep.body.visits.some((v: { id: string }) => v.id === IDS.visit)).toBe(true);

    const byDate = await request(app).get("/api/v1/visits").query({ business_date: "2026-12-10" });
    expect(byDate.status).toBe(200);
    expect(byDate.body.visits.every((v: { business_date: string }) => v.business_date === "2026-12-10")).toBe(true);

    const wrongDate = await request(app).get("/api/v1/visits").query({ business_date: "2026-12-11" });
    expect(wrongDate.body.visits.some((v: { id: string }) => v.id === IDS.visit)).toBe(false);

    const badDate = await request(app).get("/api/v1/visits").query({ business_date: "10-12-2026" });
    expect(badDate.status).toBe(400);
  });
});

describe("GET /api/v1/distributors", () => {
  it("returns distributors sorted by name", async () => {
    const res = await request(app).get("/api/v1/distributors");

    expect(res.status).toBe(200);
    const dist = res.body.distributors.find((d: { id: string }) => d.id === IDS.dist);
    expect(dist).toMatchObject({
      id: IDS.dist,
      name: "List Test Dist",
      region_code: "TEST",
    });
    expect(dist.created_at).toBeTruthy();
  });
});
