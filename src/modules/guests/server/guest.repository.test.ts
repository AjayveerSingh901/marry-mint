import { Types } from "mongoose";
import { beforeEach, expect, it, vi } from "vitest";
import { Event } from "@/modules/events/server/model";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { guestCreate, guestQuery, guestUpdate } from "../contracts";
import { findGuest, guestListFilter, writeGuest } from "./guest.repository";
import { Guest } from "./model";
import { ensureGuestStorage } from "./storage";

vi.mock("./storage", () => ({ ensureGuestStorage: vi.fn() }));
const weddingId = "a".repeat(24);
const eventId = "b".repeat(24);
const guestId = "c".repeat(24);
const actor = { weddingId, userId: "user" };
const session = {};
const record = {
  _id: new Types.ObjectId(guestId),
  __v: 2,
  name: "Sharma family",
  maxGuests: 4,
  invitedEventIds: [] as Types.ObjectId[],
  email: "",
  phone: "",
  notes: "",
  rsvpStatus: "PENDING",
  attendingCount: null,
  invitationToken: "secret-value",
  emailNormalized: "internal-value",
};
function query(value: unknown) {
  const chain = {
    session: vi.fn(),
    lean: vi.fn(async () => value),
    select: vi.fn(),
  };
  chain.session.mockReturnValue(chain);
  chain.select.mockReturnValue(chain);
  return chain;
}
beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(ensureGuestStorage).mockResolvedValue({
    connection: {
      transaction: (work: (session: unknown) => unknown) => work(session),
    },
  } as never);
  vi.spyOn(WeddingMembership, "findOne").mockReturnValue(
    query({ _id: "member" }) as never,
  );
  vi.spyOn(Wedding, "findOneAndUpdate").mockReturnValue(
    query({ _id: weddingId }) as never,
  );
  vi.spyOn(Guest, "findOne").mockReturnValue(query(record) as never);
  vi.spyOn(Guest, "findOneAndUpdate").mockReturnValue(query(record) as never);
  vi.spyOn(Guest, "create").mockResolvedValue([record] as never);
  vi.spyOn(Guest, "deleteOne").mockResolvedValue({ deletedCount: 1 } as never);
  vi.spyOn(Event, "countDocuments").mockReturnValue({
    session: vi.fn(async () => 1),
  } as never);
});
it("allows name-only groups and rejects duplicate normalized IDs and server-owned fields", () => {
  expect(
    guestCreate.safeParse({ name: "Sharma", expectedWeddingId: weddingId })
      .success,
  ).toBe(true);
  expect(
    guestCreate.safeParse({
      name: "Sharma",
      expectedWeddingId: weddingId,
      invitedEventIds: [eventId, eventId.toUpperCase()],
    }).success,
  ).toBe(false);
  for (const fields of [
    { weddingId },
    { attendingCount: 1 },
    { rsvpStatus: "ATTENDING" },
    { invitationToken: "fake" },
    { maxGuests: 0 },
  ]) {
    expect(
      guestUpdate.safeParse({ ...fields, expectedVersion: 2 }).success,
    ).toBe(false);
  }
});
it("treats search punctuation as literal text and ANDs selected filters within the wedding", () => {
  const filter = guestListFilter(
    weddingId,
    guestQuery.parse({
      search: "a.*[b]+",
      eventId,
      rsvpStatus: "PENDING",
      invitationSent: "false",
    }),
  );
  expect(filter).toMatchObject({
    weddingId,
    invitedEventIds: eventId,
    rsvpStatus: "PENDING",
    invitationSentAt: null,
  });
  const regex = filter.$or?.[0].name;
  expect(regex?.test("A.*[B]+")).toBe(true);
  expect(regex?.test("abcdefb")).toBe(false);
});
it("omits secrets and scopes reads by wedding", async () => {
  const result = await findGuest(weddingId, guestId);
  expect(Guest.findOne).toHaveBeenCalledWith({ weddingId, _id: guestId });
  expect(result).not.toHaveProperty("invitationToken");
  expect(result).not.toHaveProperty("emailNormalized");
});
it("stores a 32-byte secret and refuses unavailable event links inside the transaction", async () => {
  await writeGuest(actor, {
    kind: "create",
    fields: { name: "Sharma", email: "A@example.com" },
  });
  expect(Guest.create).toHaveBeenCalledWith(
    [
      expect.objectContaining({
        emailNormalized: "a@example.com",
        invitationToken: expect.stringMatching(/^[\w-]{43}$/),
      }),
    ],
    { session },
  );
  vi.mocked(Guest.create).mockClear();
  vi.mocked(Event.countDocuments).mockReturnValueOnce({
    session: vi.fn(async () => 0),
  } as never);
  await expect(
    writeGuest(actor, {
      kind: "create",
      fields: { name: "Sharma", invitedEventIds: [eventId] },
    }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(Event.countDocuments).toHaveBeenCalledWith({
    weddingId,
    _id: { $in: [eventId] },
    archivedAt: null,
  });
  expect(Guest.create).not.toHaveBeenCalled();
});
it("keeps a previously linked archived event and atomically guards recorded attendance", async () => {
  vi.mocked(Guest.findOne).mockReturnValueOnce(
    query({
      ...record,
      invitedEventIds: [new Types.ObjectId(eventId)],
      attendingCount: 3,
    }) as never,
  );
  await writeGuest(actor, {
    kind: "update",
    id: guestId,
    version: 2,
    fields: { maxGuests: 3, invitedEventIds: [eventId] },
  });
  expect(Event.countDocuments).not.toHaveBeenCalled();
  expect(Guest.findOneAndUpdate).toHaveBeenCalledWith(
    {
      weddingId,
      _id: guestId,
      __v: 2,
      $or: [{ attendingCount: null }, { attendingCount: { $lte: 3 } }],
    },
    { $set: { maxGuests: 3, invitedEventIds: [eventId] }, $inc: { __v: 1 } },
    expect.objectContaining({ session }),
  );
  vi.mocked(Guest.findOne).mockReturnValueOnce(
    query({ ...record, attendingCount: 3 }) as never,
  );
  await expect(
    writeGuest(actor, {
      kind: "update",
      id: guestId,
      version: 2,
      fields: { maxGuests: 2 },
    }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  expect(Guest.findOneAndUpdate).toHaveBeenCalledTimes(1);
});
it("does not delete using a stale version or a missing wedding membership", async () => {
  await expect(
    writeGuest(actor, { kind: "delete", id: guestId, version: 1 }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  vi.mocked(WeddingMembership.findOne).mockReturnValueOnce(
    query(null) as never,
  );
  await expect(
    writeGuest(actor, { kind: "delete", id: guestId, version: 2 }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(Guest.deleteOne).not.toHaveBeenCalled();
});
