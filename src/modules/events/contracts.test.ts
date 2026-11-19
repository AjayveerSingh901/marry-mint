import { describe, expect, it } from "vitest";
import {
  eventCreateSchema,
  eventQuerySchema,
  eventSchema,
  eventUpdateSchema,
  localEventSchema,
  toEventInput,
} from "./contracts";
import { eventLocalParts, formatEventTime } from "./time";

const input = {
  name: " Sangeet ",
  startsAt: "2030-02-13T19:30:00+05:30",
  endsAt: "2030-02-13T23:45:00+05:30",
};
describe("event input and Indian local time", () => {
  it("trims free-form names and accepts custom events and optional fields", () => {
    expect(
      eventSchema.parse({
        ...input,
        type: "CUSTOM",
        venueName: " Garden ",
        description: "",
        dressCode: "",
      }),
    ).toMatchObject({ name: "Sangeet", venueName: "Garden", description: "" });
  });
  it.each(["2030-02-30T19:30:00+05:30", "2030-02-13T19:30:00", "invalid"])(
    "rejects invalid or offset-free start %s",
    (startsAt) => {
      expect(eventSchema.safeParse({ ...input, startsAt }).success).toBe(false);
    },
  );
  it.each(["2030-02-13T19:30:00+05:30", "2030-02-13T19:29:00+05:30"])(
    "rejects end time %s at or before start",
    (endsAt) => {
      expect(eventSchema.safeParse({ ...input, endsAt }).success).toBe(false);
    },
  );
  it("allows partial changes and clearing but rejects ownership and version-only changes", () => {
    expect(
      eventUpdateSchema.parse({
        expectedVersion: 0,
        endsAt: null,
        address: "",
      }),
    ).toMatchObject({ endsAt: null, address: "" });
    for (const value of [
      { expectedVersion: 0 },
      { name: "Changed" },
      { expectedVersion: -1, name: "Changed" },
      { expectedVersion: 0, weddingId: "a".repeat(24) },
    ])
      expect(eventUpdateSchema.safeParse(value).success).toBe(false);
    expect(
      eventCreateSchema.safeParse({
        ...input,
        expectedWeddingId: "a".repeat(24),
        weddingId: "b".repeat(24),
      }).success,
    ).toBe(false);
  });
  it("converts explicit Indian date and time to UTC and back, including midnight", () => {
    const local = localEventSchema.parse({
      name: "Midnight reception",
      startDate: "2028-02-29",
      startTime: "00:00",
      endDate: "",
      endTime: "01:00",
    });
    const event = toEventInput(local);
    expect(event.startsAt).toBe("2028-02-28T18:30:00.000Z");
    expect(event.endsAt).toBe("2028-02-28T19:30:00.000Z");
    expect(eventLocalParts(event.startsAt)).toEqual({
      date: "2028-02-29",
      time: "00:00",
    });
    expect(formatEventTime(event.startsAt)).toMatch(/12:00\s*am/i);
  });
  it("supports overnight events and removes a cleared end", () => {
    const local = {
      name: "Reception",
      startDate: "2030-12-31",
      startTime: "23:30",
      endDate: "2031-01-01",
      endTime: "00:30",
    };
    expect(localEventSchema.safeParse(local).success).toBe(true);
    expect(toEventInput(local).endsAt).toBe("2030-12-31T19:00:00.000Z");
    expect(
      toEventInput({ ...local, endDate: "", endTime: "" }).endsAt,
    ).toBeNull();
    expect(localEventSchema.safeParse({ ...local, endTime: "" }).success).toBe(
      false,
    );
    expect(localEventSchema.safeParse({ ...local, endDate: "" }).success).toBe(
      false,
    );
  });
  it("rejects impossible local dates and bad clock times", () => {
    const local = {
      name: "Wedding",
      startDate: "2027-02-29",
      startTime: "24:00",
      endDate: "",
      endTime: "",
    };
    expect(localEventSchema.safeParse(local).success).toBe(false);
  });
  it("validates list filters without permitting tenant injection", () => {
    expect(
      eventQuerySchema.parse({ includeArchived: "true" }).includeArchived,
    ).toBe(true);
    expect(eventQuerySchema.parse({}).includeArchived).toBe(false);
    expect(eventQuerySchema.safeParse({ weddingId: "another" }).success).toBe(
      false,
    );
    expect(
      eventQuerySchema.safeParse({
        from: "2030-03-02T00:00:00Z",
        to: "2030-03-01T00:00:00Z",
      }).success,
    ).toBe(false);
  });
});
