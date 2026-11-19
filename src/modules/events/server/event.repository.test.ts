import { beforeEach, describe, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { Event } from "./model";
import {
  archiveEventRecord,
  findEventForWedding,
  insertEvent,
  listEventsForWedding,
  replaceEvent,
  upcomingEventsForWedding,
} from "./event.repository";
import { ensureEventStorage } from "./storage";

vi.mock("@/modules/weddings/server/models", () => ({
  Wedding: { findOneAndUpdate: vi.fn() },
  WeddingMembership: { findOne: vi.fn() },
}));
vi.mock("./model", () => ({
  Event: {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));
vi.mock("./storage", () => ({ ensureEventStorage: vi.fn() }));
const session = { id: "transaction" };
const actor = { userId: "u", weddingId: "a".repeat(24) };
const eventId = "c".repeat(24);
const input = {
  name: "Sangeet",
  startsAt: "2030-02-13T14:00:00Z",
  endsAt: null,
};
const record = {
  _id: new Types.ObjectId(eventId),
  weddingId: new Types.ObjectId(actor.weddingId),
  name: "Sangeet",
  startsAt: new Date(input.startsAt),
  endsAt: null,
  archivedAt: null,
  __v: 2,
};
function query(value: unknown) {
  const result = {
    lean: vi.fn().mockResolvedValue(value),
    select: vi.fn(),
    session: vi.fn(),
    sort: vi.fn(),
    limit: vi.fn(),
  };
  for (const method of [
    result.select,
    result.session,
    result.sort,
    result.limit,
  ])
    method.mockReturnValue(result);
  return result;
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(ensureEventStorage).mockResolvedValue({
    connection: {
      transaction: (work: (session: unknown) => Promise<unknown>) =>
        work(session),
    },
  } as never);
  vi.mocked(WeddingMembership.findOne).mockReturnValue(
    query({ _id: "membership" }) as never,
  );
  vi.mocked(Wedding.findOneAndUpdate).mockReturnValue(
    query({ _id: actor.weddingId }) as never,
  );
  vi.mocked(Event.findOne).mockReturnValue(query(record) as never);
  vi.mocked(Event.findOneAndUpdate).mockReturnValue(query(record) as never);
  vi.mocked(Event.find).mockReturnValue(query([record]) as never);
  vi.mocked(Event.create).mockResolvedValue([record] as never);
});

describe("event tenant isolation and transactions", () => {
  it("scopes single reads by wedding and resource and excludes tenant metadata from DTOs", async () => {
    const result = await findEventForWedding(actor.weddingId, eventId);
    expect(Event.findOne).toHaveBeenCalledWith({
      _id: eventId,
      weddingId: actor.weddingId,
    });
    expect(result).not.toHaveProperty("weddingId");
    expect(result.version).toBe(2);
  });
  it("returns NOT_FOUND for another wedding's resource", async () => {
    vi.mocked(Event.findOne).mockReturnValue(query(null) as never);
    await expect(
      findEventForWedding(actor.weddingId, eventId),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("defaults list reads to active events and applies date bounds and stable ordering", async () => {
    const from = "2030-02-01T00:00:00Z";
    const to = "2030-03-01T00:00:00Z";
    const sorted = query([record]);
    vi.mocked(Event.find).mockReturnValue(sorted as never);
    await listEventsForWedding(actor.weddingId, {
      includeArchived: false,
      from,
      to,
    });
    expect(Event.find).toHaveBeenCalledWith({
      weddingId: actor.weddingId,
      archivedAt: null,
      startsAt: { $gte: new Date(from), $lte: new Date(to) },
    });
    expect(sorted.sort).toHaveBeenCalledWith({ startsAt: 1, _id: 1 });
  });
  it("limits the dashboard to the next three active events", async () => {
    const result = query([record]);
    vi.mocked(Event.find).mockReturnValue(result as never);
    const now = new Date();
    await upcomingEventsForWedding(actor.weddingId, now);
    expect(Event.find).toHaveBeenCalledWith({
      weddingId: actor.weddingId,
      archivedAt: null,
      startsAt: { $gte: now },
    });
    expect(result.limit).toHaveBeenCalledWith(3);
  });
  it("creates with current membership and a parent wedding write in the same transaction", async () => {
    await insertEvent(actor, input);
    expect(WeddingMembership.findOne).toHaveBeenCalledWith({
      userId: actor.userId,
      weddingId: actor.weddingId,
      role: { $in: ["ADMIN", "MANAGER"] },
    });
    expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: actor.weddingId, deletedAt: null },
      { $inc: { __v: 1 } },
      { session },
    );
    expect(Event.create).toHaveBeenCalledWith(
      [{ ...input, weddingId: actor.weddingId }],
      { session },
    );
  });
  it("blocks a membership removed after the initial service read", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue(query(null) as never);
    await expect(insertEvent(actor, input)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(Event.create).not.toHaveBeenCalled();
  });
  it("blocks writes after wedding archival", async () => {
    vi.mocked(Wedding.findOneAndUpdate).mockReturnValue(query(null) as never);
    await expect(insertEvent(actor, input)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(Event.create).not.toHaveBeenCalled();
  });
  it("guards updates by version and archived state and propagates a racing conflict", async () => {
    await replaceEvent(actor, eventId, input, 2);
    expect(Event.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: eventId, weddingId: actor.weddingId, archivedAt: null, __v: 2 },
      { $set: input, $inc: { __v: 1 } },
      { session, runValidators: true, returnDocument: "after" },
    );
    vi.mocked(Event.findOneAndUpdate).mockReturnValue(query(null) as never);
    await expect(replaceEvent(actor, eventId, input, 2)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
  it("archives with a version check and treats a retry of an archived event as success", async () => {
    await archiveEventRecord(actor, eventId, 2);
    expect(Event.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: eventId, weddingId: actor.weddingId, archivedAt: null, __v: 2 },
      { $set: { archivedAt: expect.any(Date) }, $inc: { __v: 1 } },
      { session, returnDocument: "after" },
    );
    vi.mocked(Event.findOne).mockReturnValue(
      query({ ...record, archivedAt: new Date() }) as never,
    );
    vi.mocked(Event.findOneAndUpdate).mockClear();
    await expect(archiveEventRecord(actor, eventId, 2)).resolves.toEqual({
      success: true,
    });
    expect(Event.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("propagates write failures out of the transaction", async () => {
    vi.mocked(Event.create).mockRejectedValue(new Error("write failed"));
    await expect(insertEvent(actor, input)).rejects.toThrow("write failed");
  });
});
