import { beforeEach, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { Event } from "@/modules/events/server/model";
import { Wedding } from "@/modules/weddings/server/models";
import {
  checkRsvp,
  getPendingReminderGuest,
  getShareToken,
  readInvitation,
  saveRsvp,
} from "./invitation.repository";
import { Guest } from "./model";
import { ensureGuestStorage } from "./storage";

vi.mock("./storage", () => ({ ensureGuestStorage: vi.fn() }));
const session = {};
const token = "s".repeat(43);
const guestId = new Types.ObjectId("a".repeat(24));
const weddingId = new Types.ObjectId("b".repeat(24));
const eventId = new Types.ObjectId("c".repeat(24));
const guest = {
  _id: guestId,
  weddingId,
  name: "Sharma family",
  invitedEventIds: [eventId],
  maxGuests: 4,
  rsvpStatus: "PENDING",
  attendingCount: null,
  __v: 2,
  invitationToken: token,
  email: "private@example.invalid",
  notes: "private notes",
};
const attending = { status: "ATTENDING", attendingCount: 3 } as const;
function query(data: unknown) {
  const result = {
    select: vi.fn(),
    session: vi.fn(),
    sort: vi.fn(),
    lean: vi.fn(async () => data),
  };
  result.select.mockReturnValue(result);
  result.session.mockReturnValue(result);
  result.sort.mockReturnValue(result);
  return result;
}
beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(ensureGuestStorage).mockResolvedValue({
    connection: {
      transaction: (run: (value: unknown) => unknown) => run(session),
    },
  } as never);
  vi.spyOn(Guest, "findOne").mockReturnValue(query(guest) as never);
  vi.spyOn(Wedding, "findOne").mockReturnValue(
    query({
      brideName: "Ananya",
      groomName: "Kabir",
      weddingDate: "2027-02-14",
    }) as never,
  );
  vi.spyOn(Wedding, "exists").mockResolvedValue({ _id: weddingId });
  vi.spyOn(Wedding, "findOneAndUpdate").mockReturnValue(
    query({ _id: weddingId }) as never,
  );
  vi.spyOn(Event, "find").mockReturnValue(
    query([
      {
        _id: eventId,
        name: "Sangeet",
        startsAt: new Date("2027-02-13T12:00:00Z"),
      },
    ]) as never,
  );
  vi.spyOn(Event, "exists").mockImplementation(
    () =>
      Object.assign(Promise.resolve({ _id: eventId }), {
        session: vi.fn(async () => ({ _id: eventId })),
      }) as never,
  );
  vi.spyOn(Guest, "updateOne").mockResolvedValue({ matchedCount: 1 } as never);
});
it("keeps stable link retrieval inside the planner's wedding and requires an active event", async () => {
  await expect(getShareToken(String(weddingId), String(guestId))).resolves.toBe(
    token,
  );
  expect(Guest.findOne).toHaveBeenCalledWith({
    _id: String(guestId),
    weddingId: String(weddingId),
  });
  vi.mocked(Event.exists).mockResolvedValueOnce(null);
  await expect(
    getShareToken(String(weddingId), String(guestId)),
  ).rejects.toMatchObject({ code: "NO_ACTIVE_EVENTS" });
});
it("allows reminders only for a pending group with a current invitation in the planner's wedding", async () => {
  await expect(
    getPendingReminderGuest(String(weddingId), String(guestId)),
  ).resolves.toMatchObject({ invitationToken: token });
  expect(Guest.findOne).toHaveBeenCalledWith({
    _id: String(guestId),
    weddingId: String(weddingId),
  });
  vi.mocked(Guest.findOne).mockReturnValueOnce(
    query({ ...guest, rsvpStatus: "ATTENDING" }) as never,
  );
  await expect(
    getPendingReminderGuest(String(weddingId), String(guestId)),
  ).rejects.toMatchObject({ code: "RSVP_ALREADY_RECEIVED" });
  vi.mocked(Guest.findOne).mockReturnValueOnce(query(null) as never);
  await expect(
    getPendingReminderGuest(String(weddingId), String(guestId)),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  vi.mocked(Event.exists).mockResolvedValueOnce(null);
  await expect(
    getPendingReminderGuest(String(weddingId), String(guestId)),
  ).rejects.toMatchObject({ code: "NO_ACTIVE_EVENTS" });
  expect(Guest.updateOne).not.toHaveBeenCalled();
});
it("returns only public fields and scopes events by wedding, invited IDs, and archive state", async () => {
  const view = await readInvitation(token);
  expect(Event.find).toHaveBeenCalledWith({
    weddingId,
    _id: { $in: [eventId] },
    archivedAt: null,
  });
  expect(view.events.map((event) => event.name)).toEqual(["Sangeet"]);
  expect(JSON.stringify(view)).not.toMatch(/private|invitationToken|weddingId/);
  vi.mocked(Wedding.findOne).mockReturnValueOnce(query(null) as never);
  await expect(readInvitation(token)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
});
it("checks capacity and active events before allowing a response", async () => {
  await expect(
    checkRsvp(token, { ...attending, attendingCount: 5 }),
  ).rejects.toMatchObject({ code: "PARTY_SIZE_CHANGED" });
  vi.mocked(Event.exists).mockResolvedValueOnce(null);
  await expect(checkRsvp(token, attending)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
});
it("writes only the expected guest revision and rejects a concurrent change", async () => {
  const expected = { id: String(guestId), version: 2 };
  await expect(saveRsvp(token, attending, expected)).resolves.toMatchObject(
    attending,
  );
  expect(Guest.updateOne).toHaveBeenCalledWith(
    {
      _id: guestId,
      weddingId,
      invitationToken: token,
      __v: 2,
      maxGuests: { $gte: 3 },
    },
    expect.objectContaining({ $inc: { __v: 1 } }),
    expect.objectContaining({ session }),
  );
  vi.mocked(Guest.updateOne).mockResolvedValueOnce({
    matchedCount: 0,
  } as never);
  await expect(saveRsvp(token, attending, expected)).rejects.toMatchObject({
    code: "CONFLICT",
  });
});
it("does not rewrite an identical response", async () => {
  const savedDate = new Date("2027-01-01T00:00:00Z");
  vi.mocked(Guest.findOne).mockReturnValueOnce(
    query({
      ...guest,
      rsvpStatus: "ATTENDING",
      attendingCount: 3,
      rsvpUpdatedAt: savedDate,
    }) as never,
  );
  await expect(
    saveRsvp(token, attending, { id: String(guestId), version: 2 }),
  ).resolves.toEqual({ ...attending, updatedAt: savedDate.toISOString() });
  expect(Guest.updateOne).not.toHaveBeenCalled();
});
