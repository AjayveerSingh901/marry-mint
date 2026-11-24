import { beforeEach, expect, it, vi } from "vitest";
import { changeVendorRecord, createVendorRecord } from "./vendor.repository";

const mocks = vi.hoisted(() => ({
  session: {},
  lock: vi.fn(),
  countEvents: vi.fn(),
  create: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
}));
vi.mock("@/modules/weddings/server/planning-write", () => ({
  lockPlanningWedding: mocks.lock,
}));
vi.mock("@/modules/events/server/model", () => ({
  Event: { countDocuments: mocks.countEvents },
}));
vi.mock("./model", () => ({
  Vendor: {
    create: mocks.create,
    findOne: mocks.find,
    findOneAndUpdate: mocks.update,
  },
}));
vi.mock("./storage", () => ({
  ensureVendorStorage: async () => ({
    connection: {
      transaction: (operation: (session: object) => unknown) =>
        operation(mocks.session),
    },
  }),
}));

const actor = { userId: "a".repeat(24), weddingId: "b".repeat(24) };
const vendorId = "c".repeat(24);
const eventId = "d".repeat(24);
const fields = { name: "Caterer", category: "CATERER" } as const;
const stored = { ...fields, _id: vendorId, __v: 1, eventIds: [eventId] };
function query(record: unknown) {
  return {
    session: () => query(record),
    select: () => query(record),
    lean: async () => record,
  };
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.find.mockReturnValue(query(stored));
});

it("rejects foreign or archived events linked to a new vendor", async () => {
  mocks.countEvents.mockReturnValue({ session: async () => 0 });
  await expect(
    createVendorRecord(actor, { ...fields, eventIds: [eventId] }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(mocks.lock).toHaveBeenCalledWith(actor, mocks.session);
  expect(mocks.countEvents).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    _id: { $in: [eventId] },
    archivedAt: null,
  });
  expect(mocks.create).not.toHaveBeenCalled();
});

it("only validates newly added events and leaves existing references available", async () => {
  mocks.update.mockReturnValue(query(stored));
  await expect(
    changeVendorRecord(actor, vendorId, 1, { eventIds: [eventId] }),
  ).resolves.toMatchObject({ eventIds: [eventId] });
  expect(mocks.countEvents).not.toHaveBeenCalled();
});

it("checks version and wedding scope when archiving and only sets the archive date", async () => {
  const archivedAt = new Date("2026-11-24T01:00:00Z");
  await expect(
    changeVendorRecord(actor, vendorId, 0, { archivedAt }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  expect(mocks.update).not.toHaveBeenCalled();
  mocks.update.mockReturnValue(query({ ...stored, archivedAt, __v: 2 }));
  await expect(
    changeVendorRecord(actor, vendorId, 1, { archivedAt }),
  ).resolves.toMatchObject({ archivedAt: archivedAt.toISOString() });
  expect(mocks.update).toHaveBeenCalledWith(
    { weddingId: actor.weddingId, _id: vendorId, archivedAt: null, __v: 1 },
    { $set: { archivedAt }, $inc: { __v: 1 } },
    expect.objectContaining({ session: mocks.session }),
  );
});
