import { describe, expect, it } from "vitest";
import { weddingSchema, weddingUpdateSchema } from "./contracts";

const input = {
  brideName: " Ananya ",
  groomName: "Rohan",
  weddingDate: "2028-02-29",
  timeZone: "Asia/Kolkata",
  location: { formattedAddress: " Udaipur, India " },
};

describe("wedding edit precondition", () => {
  it("requires changes in addition to the expected wedding ID", () => {
    expect(
      weddingUpdateSchema.safeParse({ expectedWeddingId: "a".repeat(24) })
        .success,
    ).toBe(false);
  });
  it("normalizes the expected ID and excludes it from wedding creation", () => {
    expect(
      weddingUpdateSchema.parse({
        expectedWeddingId: "A".repeat(24),
        title: "Changed",
      }).expectedWeddingId,
    ).toBe("a".repeat(24));
    expect(
      weddingSchema.safeParse({ ...input, expectedWeddingId: "a".repeat(24) })
        .success,
    ).toBe(false);
  });
});
describe("wedding creation contract", () => {
  it.each(["00:00", "12:00", "18:30", "23:59", "", undefined])(
    "accepts optional local clock time %s",
    (weddingTime) => {
      expect(weddingSchema.safeParse({ ...input, weddingTime }).success).toBe(
        true,
      );
    },
  );
  it.each(["24:00", "18:60", "6:30 PM", "18:30:00", "18:30Z"])(
    "rejects malformed local clock time %s",
    (weddingTime) => {
      expect(weddingSchema.safeParse({ ...input, weddingTime }).success).toBe(
        false,
      );
    },
  );
  it("allows clearing a saved time without adding time fields to unrelated edits", () => {
    expect(
      weddingUpdateSchema.parse({
        expectedWeddingId: "a".repeat(24),
        weddingTime: "",
      }),
    ).toEqual({
      expectedWeddingId: "a".repeat(24),
      weddingTime: "",
    });
    expect(
      weddingUpdateSchema.parse({
        expectedWeddingId: "a".repeat(24),
        title: "Our wedding",
      }),
    ).not.toHaveProperty("weddingTime");
  });
  it("trims names and manual locations and preserves a calendar date", () => {
    const data = weddingSchema.parse(input);
    expect(data.brideName).toBe("Ananya");
    expect(data.location.formattedAddress).toBe("Udaipur, India");
    expect(data.weddingDate).toBe("2028-02-29");
  });
  it.each([
    "2027-02-29",
    "2028-04-31",
    "2028-13-01",
    "2028-02-29T00:00:00Z",
    "",
  ])("rejects invalid calendar date %s", (weddingDate) => {
    expect(weddingSchema.safeParse({ ...input, weddingDate }).success).toBe(
      false,
    );
  });
  it.each(["brideName", "groomName"])("requires a nonblank %s", (field) => {
    expect(weddingSchema.safeParse({ ...input, [field]: "   " }).success).toBe(
      false,
    );
  });
  it("rejects missing location and unrecognized time zone", () => {
    expect(
      weddingSchema.safeParse({ ...input, location: { formattedAddress: " " } })
        .success,
    ).toBe(false);
    expect(
      weddingSchema.safeParse({ ...input, timeZone: "Invented/Zone" }).success,
    ).toBe(false);
  });
  it("rejects injected wedding ownership and role fields", () => {
    expect(
      weddingSchema.safeParse({
        ...input,
        weddingId: "another-wedding",
        role: "ADMIN",
      }).success,
    ).toBe(false);
  });
  it("caps optional content", () => {
    expect(
      weddingSchema.safeParse({ ...input, description: "a".repeat(2001) })
        .success,
    ).toBe(false);
    expect(
      weddingSchema.safeParse({ ...input, title: "a".repeat(201) }).success,
    ).toBe(false);
  });
});
