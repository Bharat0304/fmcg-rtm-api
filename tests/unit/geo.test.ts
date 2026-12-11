import { describe, expect, it } from "vitest";
import { haversineMeters } from "../../src/common/geo";

describe("haversineMeters", () => {
  it("returns ~111195m for one degree of longitude at the equator", () => {
    const d = haversineMeters(0, 0, 0, 1);
    expect(d).toBeCloseTo(111194.93, 1);
  });

  it("returns ~111195m for one degree of latitude", () => {
    const d = haversineMeters(0, 0, 1, 0);
    expect(d).toBeCloseTo(111194.93, 1);
  });

  it("returns 0 for identical coordinates", () => {
    expect(haversineMeters(12.97, 77.59, 12.97, 77.59)).toBe(0);
  });

  it("is symmetric", () => {
    const a = haversineMeters(12.97, 77.59, 13.05, 77.62);
    const b = haversineMeters(13.05, 77.62, 12.97, 77.59);
    expect(a).toBeCloseTo(b, 10);
  });
});
