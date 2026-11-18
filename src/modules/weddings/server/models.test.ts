import { describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { Wedding, WeddingMembership } from "./models";

const input = {
  brideName: "Ananya",
  groomName: "Rohan",
  weddingDate: "2027-02-14",
  timeZone: "Asia/Kolkata",
  location: { formattedAddress: "Udaipur" },
  createdByUserId: new Types.ObjectId(),
  website: { slug: "ananya-rohan" },
  gallery: { token: "random-gallery-secret" },
};
describe("wedding persistence constraints", () => {
  it("allows absent or cleared wedding time and validates manually entered times", async () => {
    for (const weddingTime of [undefined, "", "00:00", "18:30"]) {
      await expect(
        new Wedding({ ...input, weddingTime }).validate(),
      ).resolves.toBeUndefined();
    }
    await expect(
      new Wedding({ ...input, weddingTime: "25:00" }).validate(),
    ).rejects.toHaveProperty("errors.weddingTime");
  });
  it("enforces a unique membership per user and unique public slugs", () => {
    expect(WeddingMembership.schema.indexes()).toContainEqual([
      { userId: 1 },
      expect.objectContaining({ unique: true }),
    ]);
    expect(Wedding.schema.indexes()).toContainEqual([
      { "website.slug": 1 },
      expect.objectContaining({ unique: true }),
    ]);
    expect(Wedding.schema.path("gallery.token").options.select).toBe(false);
  });
  it("rejects invalid dates, time zones, roles, and missing locations", async () => {
    await expect(
      new Wedding({ ...input, weddingDate: "2027-02-29" }).validate(),
    ).rejects.toHaveProperty("errors.weddingDate");
    await expect(
      new Wedding({ ...input, timeZone: "Invalid/Zone" }).validate(),
    ).rejects.toHaveProperty("errors.timeZone");
    await expect(
      new Wedding({ ...input, location: {} }).validate(),
    ).rejects.toHaveProperty(["errors", "location.formattedAddress"]);
    await expect(
      new WeddingMembership({
        userId: new Types.ObjectId(),
        weddingId: new Types.ObjectId(),
        role: "OWNER",
      }).validate(),
    ).rejects.toHaveProperty("errors.role");
    await expect(new Wedding(input).validate()).resolves.toBeUndefined();
  });
});
