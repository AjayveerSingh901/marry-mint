import { describe, expect, it } from "vitest";
import { getWeddingDaysRemaining } from "./countdown";

describe("wedding calendar countdown", () => {
  it("uses the wedding's calendar day across opposite time zones", () => {
    const now = new Date("2026-11-18T20:00:00Z");
    expect(getWeddingDaysRemaining("2026-11-20", "Asia/Kolkata", now)).toBe(1);
    expect(
      getWeddingDaysRemaining("2026-11-20", "America/Los_Angeles", now),
    ).toBe(2);
  });
  it("returns zero for today and a signed offset for past dates", () => {
    const now = new Date("2026-11-18T10:00:00Z");
    expect(getWeddingDaysRemaining("2026-11-18", "Asia/Kolkata", now)).toBe(0);
    expect(getWeddingDaysRemaining("2026-11-17", "Asia/Kolkata", now)).toBe(-1);
  });
  it("counts leap days", () => {
    expect(
      getWeddingDaysRemaining(
        "2028-03-01",
        "UTC",
        new Date("2028-02-28T12:00:00Z"),
      ),
    ).toBe(2);
  });
  it.each(["2027-03-14T07:00:00Z", "2027-11-07T06:00:00Z"])(
    "counts calendar days across daylight-saving changes at %s",
    (timestamp) => {
      const now = new Date(timestamp);
      const target = timestamp.startsWith("2027-03")
        ? "2027-03-15"
        : "2027-11-08";
      expect(getWeddingDaysRemaining(target, "America/New_York", now)).toBe(1);
    },
  );
});
