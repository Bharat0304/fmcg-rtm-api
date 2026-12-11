import { describe, expect, it } from "vitest";
import {
  businessDateForInstant,
  isValidDateOnly,
  parseBusinessDate,
  weekdayIndexOf,
  weekdayNameOf,
} from "../../src/common/businessDate";

describe("isValidDateOnly", () => {
  it("accepts real dates", () => {
    expect(isValidDateOnly("2026-12-14")).toBe(true);
  });

  it("rejects malformed and impossible dates", () => {
    expect(isValidDateOnly("14-12-2026")).toBe(false);
    expect(isValidDateOnly("2026-2-3")).toBe(false);
    expect(isValidDateOnly("2026-02-30")).toBe(false);
    expect(isValidDateOnly("not-a-date")).toBe(false);
  });
});

describe("weekday helpers", () => {
  it("derives weekday from the date itself, not the server clock", () => {
    expect(weekdayNameOf("2026-12-14")).toBe("MONDAY");
    expect(weekdayNameOf("2026-12-15")).toBe("TUESDAY");
    expect(weekdayIndexOf("2026-12-14")).toBe(1);
  });
});

describe("parseBusinessDate", () => {
  it("returns a UTC-midnight Date", () => {
    const d = parseBusinessDate("2026-12-14");
    expect(d.toISOString()).toBe("2026-12-14T00:00:00.000Z");
  });
});

describe("businessDateForInstant", () => {
  it("converts an instant to the business-timezone calendar date", () => {
    const instant = new Date("2026-12-14T19:00:00.000Z");
    expect(businessDateForInstant(instant, "Asia/Kolkata").toISOString()).toBe(
      "2026-12-15T00:00:00.000Z",
    );
    expect(businessDateForInstant(instant, "UTC").toISOString()).toBe(
      "2026-12-14T00:00:00.000Z",
    );
  });
});
