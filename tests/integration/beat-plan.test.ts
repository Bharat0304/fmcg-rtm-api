import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import { parseBusinessDate } from "../../src/common/businessDate";
import { haversineMeters } from "../../src/common/geo";

const IDS = {
  distributor: "e0000000-0000-4000-8000-000000000001",
  rep: "e0000000-0000-4000-8000-000000000002",
  beat: "e0000000-0000-4000-8000-000000000003",
  outletFar: "e0000000-0000-4000-8000-000000000011",
  outletA: "e0000000-0000-4000-8000-000000000012",
  outletB: "e0000000-0000-4000-8000-000000000013",
};

const MONDAY = "2026-12-14";
const TUESDAY = "2026-12-15";
const START = { lat: "12.9700", lng: "77.5900" };

const OUTLET_FAR_COORDS = { lat: 13.05, lng: 77.62 };
const OUTLET_NEAR_COORDS = { lat: 12.97, lng: 77.59 };

beforeAll(async () => {
  await prisma.distributor.create({
    data: { id: IDS.distributor, name: "Beat Test Dist", regionCode: "TEST" },
  });
  await prisma.salesRep.create({
    data: {
      id: IDS.rep,
      name: "Test Rep",
      phone: "+910000000000",
      distributorId: IDS.distributor,
    },
  });
  await prisma.beat.create({
    data: {
      id: IDS.beat,
      name: "Monday Test Beat",
      salesRepId: IDS.rep,
      dayOfWeek: "MONDAY",
    },
  });
  const outlets = [
    { id: IDS.outletFar, name: "Far Outlet", beatId: IDS.beat, ...OUTLET_FAR_COORDS, creditLimit: 10000, currentDue: 0 },
    { id: IDS.outletA, name: "Near Outlet A", beatId: IDS.beat, ...OUTLET_NEAR_COORDS, creditLimit: 10000, currentDue: 0 },
    { id: IDS.outletB, name: "Near Outlet B", beatId: IDS.beat, ...OUTLET_NEAR_COORDS, creditLimit: 10000, currentDue: 0 },
  ];
  for (const o of outlets) {
    await prisma.outlet.create({ data: o });
  }
  await prisma.visit.create({
    data: {
      salesRepId: IDS.rep,
      outletId: IDS.outletA,
      lat: 12.97,
      lng: 77.59,
      distanceMeters: 0,
      businessDate: parseBusinessDate(MONDAY),
    },
  });
  await prisma.visit.create({
    data: {
      salesRepId: IDS.rep,
      outletId: IDS.outletB,
      lat: 12.97,
      lng: 77.59,
      distanceMeters: 0,
      businessDate: parseBusinessDate("2026-12-13"),
    },
  });
});

afterAll(async () => {
  await prisma.visit.deleteMany({ where: { salesRepId: IDS.rep } });
  await prisma.outlet.deleteMany({ where: { beatId: IDS.beat } });
  await prisma.beat.deleteMany({ where: { id: IDS.beat } });
  await prisma.salesRep.deleteMany({ where: { id: IDS.rep } });
  await prisma.distributor.deleteMany({ where: { id: IDS.distributor } });
  await prisma.$disconnect();
});

describe("GET /api/v1/reps/:repId/beat-plan", () => {
  it("returns outlets sorted nearest to farthest with distances", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: MONDAY, ...START });

    expect(res.status).toBe(200);
    expect(res.body.rep.id).toBe(IDS.rep);
    expect(res.body.day_of_week).toBe("MONDAY");
    expect(res.body.beat.id).toBe(IDS.beat);

    const ids = res.body.outlets.map((o: { id: string }) => o.id);
    expect(ids).toEqual([IDS.outletA, IDS.outletB, IDS.outletFar]);

    const distances = res.body.outlets.map((o: { distance_meters: number }) => o.distance_meters);
    expect(distances[0]).toBe(0);
    expect(distances[2]).toBeCloseTo(
      haversineMeters(12.97, 77.59, OUTLET_FAR_COORDS.lat, OUTLET_FAR_COORDS.lng),
      1,
    );
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
    }
  });

  it("breaks equal-distance ties by outlet id", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: MONDAY, ...START });

    const near = res.body.outlets.slice(0, 2);
    expect(near[0].id < near[1].id).toBe(true);
    expect(near[0].distance_meters).toBe(near[1].distance_meters);
  });

  it("sorts by outlet id deterministically when coordinates are omitted", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: MONDAY });

    expect(res.status).toBe(200);
    const ids = res.body.outlets.map((o: { id: string }) => o.id);
    expect(ids).toEqual([IDS.outletFar, IDS.outletA, IDS.outletB]);
    expect(res.body.outlets.every((o: { distance_meters: unknown }) => o.distance_meters === null)).toBe(true);
  });

  it("marks visited_today only for the requested business date", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: MONDAY });

    const byId = new Map(res.body.outlets.map((o: { id: string; visited_today: boolean }) => [o.id, o.visited_today]));
    expect(byId.get(IDS.outletA)).toBe(true);
    expect(byId.get(IDS.outletB)).toBe(false);
    expect(byId.get(IDS.outletFar)).toBe(false);
  });

  it("returns an empty beat payload when the rep has no beat that weekday", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: TUESDAY });

    expect(res.status).toBe(200);
    expect(res.body.beat).toBeNull();
    expect(res.body.day_of_week).toBe("TUESDAY");
    expect(res.body.outlets).toEqual([]);
  });

  it("returns 404 for an unknown rep", async () => {
    const res = await request(app)
      .get(`/api/v1/reps/e0000000-0000-4000-8000-00000000ffff/beat-plan`)
      .query({ date: MONDAY });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for a malformed rep id", async () => {
    const res = await request(app)
      .get("/api/v1/reps/not-a-uuid/beat-plan")
      .query({ date: MONDAY });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it.each(["15-12-2026", "2026-02-30", "2026/12/14", "tomorrow"])(
    "returns 400 for invalid date %s",
    async (date) => {
      const res = await request(app)
        .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
        .query({ date });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    },
  );

  it("returns 400 when date is missing", async () => {
    const res = await request(app).get(`/api/v1/reps/${IDS.rep}/beat-plan`);
    expect(res.status).toBe(400);
  });

  it.each([
    { lat: "100", lng: "77.5" },
    { lat: "-91", lng: "77.5" },
    { lat: "12.9", lng: "181" },
    { lat: "12.9", lng: "-181" },
    { lat: "abc", lng: "77.5" },
    { lat: "12.9" },
    { lng: "77.5" },
  ])("returns 400 for invalid coordinate pair %j", async (coords) => {
    const res = await request(app)
      .get(`/api/v1/reps/${IDS.rep}/beat-plan`)
      .query({ date: MONDAY, ...coords });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
