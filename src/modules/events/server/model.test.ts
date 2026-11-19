import { Types } from "mongoose";
import { expect, it } from "vitest";
import { Event } from "./model";

const input = {
  weddingId: new Types.ObjectId(),
  name: "Sangeet",
  startsAt: new Date("2030-02-13T14:00:00Z"),
};
it("requires a tenant and start and rejects malformed dates and unsupported event types", async () => {
  for (const changes of [
    { weddingId: null },
    { startsAt: "invalid" },
    { name: " " },
    { type: "OTHER" },
  ])
    await expect(
      new Event({ ...input, ...changes }).validate(),
    ).rejects.toThrow();
  await expect(new Event(input).validate()).resolves.toBeUndefined();
});
it("enforces the end/start order on persisted documents", async () => {
  await expect(
    new Event({ ...input, endsAt: input.startsAt }).validate(),
  ).rejects.toHaveProperty("errors.endsAt");
  await expect(
    new Event({
      ...input,
      endsAt: new Date("2030-02-13T15:00:00Z"),
    }).validate(),
  ).resolves.toBeUndefined();
});
