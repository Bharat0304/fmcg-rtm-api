import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app";
import { env } from "../../src/config/env";
import { prisma } from "../../src/lib/prisma";
import { businessDateForInstant, parseBusinessDate } from "../../src/common/businessDate";

const IDS = {
  distributor: "e1000000-0000-4000-8000-000000000001",
  repA: "e1000000-0000-4000-8000-000000000002",
  repB: "e1000000-0000-4000-8000-000000000003",
  beatA: "e1000000-0000-4000-8000-000000000004",
  beatB: "e1000000-0000-4000-8000-000000000005",
  outletWithin: "e1000000-0000-4000-8000-000000000011",
  outletFar: "e1000000-0000-4000-8000-000000000012",
  outletBoundary: "e1000000-0000-4000-8000-000000000013",
  outletConcurrent: "e1000000-0000-4000-8000-000000000014",
  outletOtherDay: "e1000000-0000-4000-8000-000000000015",
  outletDuplicate: "e1000000-0000-4000-8000-000000000016",
  outletOtherRep: "e1000000-0000-4000-8000-000000000017",
};

const BOUNDARY_OUTLET = { lat: 10.0, lng: 76.0 };
const BOUNDARY_DELTA_DEG = (500 / 6_371_000) * (180 / Math.PI);
const BOUNDARY_POINT = {
  lat: BOUNDARY_OUTLET.lat + BOUNDARY_DELTA_DEG,
  lng: BOUNDARY_OUTLET.lng,
};

function todayBusinessDate(): Date {
  return businessDateForInstant(new Date(), env.BUSINESS_TIMEZONE);
}

function yesterdayBusinessDate(): Date {
  return new Date(todayBusinessDate().getTime() - 86_400_000);
}

beforeAll(async () => {
  await prisma.distributor.create({
    data: { id: IDS.distributor, name: "Checkin Test Dist", regionCode: "TEST" },
  });
  for (const rep of [
    { id: IDS.repA, name: "Rep A" },
    { id: IDS.repB, name: "Rep B" },
  ]) {
    await prisma.salesRep.create({
      data: { ...rep, phone: "+910000000001", distributorId: IDS.distributor },
    });
  }
  await prisma.beat.create({
    data: { id: IDS.beatA, name: "Beat A", salesRepId: IDS.repA, dayOfWeek: "MONDAY" },
  });
  await prisma.beat.create({
    data: { id: IDS.beatB, name: "Beat B", salesRepId: IDS.repB, dayOfWeek: "MONDAY" },
  });

  const mk = (id: string, name: string, beatId: string, lat: number, lng: number) => ({
    id,
    name,
    beatId,
    lat,
    lng,
    creditLimit: 10000,
    currentDue: 0,
  });

  const outlets = [
    mk(IDS.outletWithin, "Within 500", IDS.beatA, 12.97, 77.59),
    mk(IDS.outletFar, "Far Away", IDS.beatA, 12.97, 77.59),
    mk(IDS.outletBoundary, "Boundary", IDS.beatA, BOUNDARY_OUTLET.lat, BOUNDARY_OUTLET.lng),
    mk(IDS.outletConcurrent, "Concurrent", IDS.beatA, 12.98, 77.6),
    mk(IDS.outletOtherDay, "Other Day", IDS.beatA, 12.975, 77.595),
    mk(IDS.outletDuplicate, "Duplicate", IDS.beatA, 12.972, 77.592),
    mk(IDS.outletOtherRep, "Other Rep", IDS.beatB, 12.971, 77.591),
  ];
  for (const o of outlets) {
    await prisma.outlet.create({ data: o });
  }

  await prisma.visit.create({
    data: {
      salesRepId: IDS.repA,
      outletId: IDS.outletOtherDay,
      lat: 12.975,
      lng: 77.595,
      distanceMeters: 0,
      businessDate: yesterdayBusinessDate(),
    },
  });
});

afterAll(async () => {
  await prisma.visit.deleteMany({ where: { salesRepId: { in: [IDS.repA, IDS.repB] } } });
  await prisma.outlet.deleteMany({ where: { beatId: { in: [IDS.beatA, IDS.beatB] } } });
  await prisma.beat.deleteMany({ where: { id: { in: [IDS.beatA, IDS.beatB] } } });
  await prisma.salesRep.deleteMany({ where: { id: { in: [IDS.repA, IDS.repB] } } });
  await prisma.distributor.deleteMany({ where: { id: IDS.distributor } });
  await prisma.$disconnect();
});

const URL = "/api/v1/visits/check-in";

describe("POST /api/v1/visits/check-in", () => {
  it("accepts a check-in within 500 metres", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletWithin,
      lat: 12.973,
      lng: 77.59,
    });

    expect(res.status).toBe(201);
    expect(res.body.visit.sales_rep_id).toBe(IDS.repA);
    expect(res.body.visit.outlet_id).toBe(IDS.outletWithin);
    expect(res.body.visit.distance_meters).toBeGreaterThan(0);
    expect(res.body.visit.distance_meters).toBeLessThanOrEqual(500);
    expect(res.body.visit.business_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(res.body.visit.checked_in_at).toBeTruthy();
  });

  it("accepts a check-in at exactly 500 metres", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletBoundary,
      lat: BOUNDARY_POINT.lat,
      lng: BOUNDARY_POINT.lng,
    });

    expect(res.status).toBe(201);
    expect(res.body.visit.distance_meters).toBeCloseTo(500, 1);
  });

  it("rejects a check-in beyond 500 metres with 403", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletFar,
      lat: 13.5,
      lng: 78.5,
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("OUTSIDE_GEOFENCE");

    const count = await prisma.visit.count({
      where: { salesRepId: IDS.repA, outletId: IDS.outletFar },
    });
    expect(count).toBe(0);
  });

  it("rejects a rep checking into another rep's outlet", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletOtherRep,
      lat: 12.971,
      lng: 77.591,
    });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("OUTLET_NOT_ASSIGNED");
  });

  it("returns 404 for an unknown rep", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: "e1000000-0000-4000-8000-00000000ffff",
      outlet_id: IDS.outletWithin,
      lat: 12.97,
      lng: 77.59,
    });
    expect(res.status).toBe(404);
  });

  it("returns 404 for an unknown outlet", async () => {
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: "e1000000-0000-4000-8000-00000000ffff",
      lat: 12.97,
      lng: 77.59,
    });
    expect(res.status).toBe(404);
  });

  it.each([
    { sales_rep_id: "not-a-uuid", outlet_id: IDS.outletWithin, lat: 12.97, lng: 77.59 },
    { sales_rep_id: IDS.repA, outlet_id: "nope", lat: 12.97, lng: 77.59 },
    { sales_rep_id: IDS.repA, outlet_id: IDS.outletWithin, lat: 100, lng: 77.59 },
    { sales_rep_id: IDS.repA, outlet_id: IDS.outletWithin, lat: 12.97, lng: 200 },
    { sales_rep_id: IDS.repA, outlet_id: IDS.outletWithin, lat: 12.97 },
    { sales_rep_id: IDS.repA, outlet_id: IDS.outletWithin, lat: 12.97, lng: 77.59, checked_in_at: "2020-01-01T00:00:00Z" },
    { sales_rep_id: IDS.repA, outlet_id: IDS.outletWithin, lat: 12.97, lng: 77.59, timestamp: 123 },
  ])("returns 400 for invalid payload %j", async (body) => {
    const res = await request(app).post(URL).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("uses the server timestamp and permits check-in on a new business date", async () => {
    const before = Date.now();
    const res = await request(app).post(URL).send({
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletOtherDay,
      lat: 12.975,
      lng: 77.595,
    });
    const after = Date.now();

    expect(res.status).toBe(201);
    const checkedInAt = new Date(res.body.visit.checked_in_at).getTime();
    expect(checkedInAt).toBeGreaterThanOrEqual(before - 1000);
    expect(checkedInAt).toBeLessThanOrEqual(after + 1000);

    const expectedBusinessDate = todayBusinessDate().toISOString().slice(0, 10);
    expect(res.body.visit.business_date).toBe(expectedBusinessDate);
  });

  it("rejects a duplicate check-in on the same business date with 409", async () => {
    const body = {
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletDuplicate,
      lat: 12.972,
      lng: 77.592,
    };

    const first = await request(app).post(URL).send(body);
    expect(first.status).toBe(201);

    const second = await request(app).post(URL).send(body);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("DUPLICATE_CHECK_IN");

    const count = await prisma.visit.count({
      where: {
        salesRepId: IDS.repA,
        outletId: IDS.outletDuplicate,
        businessDate: todayBusinessDate(),
      },
    });
    expect(count).toBe(1);
  });

  it("allows a check-in when a visit exists only on a different business date", async () => {
    const existing = await prisma.visit.findFirst({
      where: { salesRepId: IDS.repA, outletId: IDS.outletOtherDay },
    });
    expect(existing?.businessDate.getTime()).toBe(yesterdayBusinessDate().getTime());
  });

  it("handles concurrent duplicate requests with exactly one success", async () => {
    const body = {
      sales_rep_id: IDS.repA,
      outlet_id: IDS.outletConcurrent,
      lat: 12.98,
      lng: 77.6,
    };

    const [r1, r2] = await Promise.all([
      request(app).post(URL).send(body),
      request(app).post(URL).send(body),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const count = await prisma.visit.count({
      where: {
        salesRepId: IDS.repA,
        outletId: IDS.outletConcurrent,
        businessDate: todayBusinessDate(),
      },
    });
    expect(count).toBe(1);
  });
});
