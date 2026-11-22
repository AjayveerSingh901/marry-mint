import { beforeEach, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { TeamInvitation } from "./model";
import { ensureTeamStorage } from "./storage";
import {
  changeTeamMembership,
  joinInvitation,
  inspectInvitation,
  revokeInvitation,
} from "./team.repository";

vi.mock("./storage", () => ({ ensureTeamStorage: vi.fn() }));
const weddingId = new Types.ObjectId("a".repeat(24));
const inviteId = new Types.ObjectId("b".repeat(24));
const user = { id: "c".repeat(24), email: "Planner@example.com" };
const invite = {
  _id: inviteId,
  weddingId,
  status: "PENDING",
  expiresAt: new Date("2099-01-01"),
  email: "planner@example.com",
  role: "MANAGER",
  tokenHash: "private",
};
const session = {};
function query(value: unknown) {
  const q = {
    select: vi.fn(),
    session: vi.fn(),
    lean: vi.fn(async () => value),
  };
  q.select.mockReturnValue(q);
  q.session.mockReturnValue(q);
  return q;
}
beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(ensureTeamStorage).mockResolvedValue({
    connection: {
      transaction: (fn: (session: unknown) => unknown) => fn(session),
    },
  } as never);
  vi.spyOn(TeamInvitation, "findOne").mockReturnValue(query(invite) as never);
  vi.spyOn(TeamInvitation, "updateOne").mockResolvedValue({
    modifiedCount: 1,
  } as never);
  vi.spyOn(Wedding, "findOne").mockReturnValue(
    query({
      brideName: "Ananya",
      groomName: "Kabir",
      weddingDate: "2030-01-01",
    }) as never,
  );
  vi.spyOn(Wedding, "findOneAndUpdate").mockReturnValue(
    query({ _id: weddingId, createdByUserId: "d".repeat(24) }) as never,
  );
  vi.spyOn(WeddingMembership, "findOne").mockReturnValue(query(null) as never);
  vi.spyOn(WeddingMembership, "create").mockResolvedValue([] as never);
  vi.spyOn(WeddingMembership, "updateOne").mockResolvedValue({
    matchedCount: 1,
  } as never);
  vi.spyOn(WeddingMembership, "deleteOne").mockResolvedValue({
    deletedCount: 1,
  } as never);
  vi.spyOn(WeddingMembership, "countDocuments").mockReturnValue({
    session: vi.fn(async () => 2),
  } as never);
});

const actor = { userId: user.id, weddingId: String(weddingId) };
const memberId = "e".repeat(24);
function targetMember(value: unknown) {
  vi.mocked(WeddingMembership.findOne)
    .mockReturnValueOnce(query({ _id: "acting-admin" }) as never)
    .mockReturnValueOnce(query(value) as never);
}
it("changes a current member's role within the authorized wedding transaction", async () => {
  targetMember({ role: "MANAGER", userId: "f".repeat(24) });
  await expect(
    changeTeamMembership(actor, memberId, { role: "ADMIN" }),
  ).resolves.toEqual({ role: "ADMIN" });
  expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: actor.weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  );
  expect(WeddingMembership.updateOne).toHaveBeenCalledWith(
    { _id: memberId, weddingId: actor.weddingId },
    { $set: { role: "ADMIN" } },
    { session, runValidators: true },
  );
});
it("removes only the wedding membership", async () => {
  targetMember({ role: "MANAGER", userId: "f".repeat(24) });
  await expect(
    changeTeamMembership(actor, memberId, { remove: true }),
  ).resolves.toEqual({ success: true });
  expect(WeddingMembership.deleteOne).toHaveBeenCalledWith(
    { _id: memberId, weddingId: actor.weddingId },
    { session },
  );
  expect(WeddingMembership.updateOne).not.toHaveBeenCalled();
});
it("denies writes by a Manager and hides cross-wedding membership IDs", async () => {
  await expect(
    changeTeamMembership(actor, memberId, { remove: true }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  targetMember(null);
  await expect(
    changeTeamMembership(actor, memberId, { role: "ADMIN" }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(WeddingMembership.findOne).toHaveBeenLastCalledWith({
    _id: memberId,
    weddingId: actor.weddingId,
  });
  expect(WeddingMembership.deleteOne).not.toHaveBeenCalled();
  expect(WeddingMembership.updateOne).not.toHaveBeenCalled();
});
it.each([{ remove: true } as const, { role: "MANAGER" } as const])(
  "protects the creator and the last Admin from %o",
  async (change) => {
    targetMember({ role: "ADMIN", userId: "d".repeat(24) });
    await expect(
      changeTeamMembership(actor, memberId, change),
    ).rejects.toMatchObject({ code: "CREATOR_PROTECTED" });
    targetMember({ role: "ADMIN", userId: "f".repeat(24) });
    vi.mocked(WeddingMembership.countDocuments).mockReturnValueOnce({
      session: vi.fn(async () => 1),
    } as never);
    await expect(
      changeTeamMembership(actor, memberId, change),
    ).rejects.toMatchObject({ code: "LAST_ADMIN" });
    expect(WeddingMembership.deleteOne).not.toHaveBeenCalled();
    expect(WeddingMembership.updateOne).not.toHaveBeenCalled();
  },
);
it("claims the pending invitation and creates the offered membership in the same transaction", async () => {
  await expect(joinInvitation("hash", user)).resolves.toEqual({
    weddingId: String(weddingId),
    role: "MANAGER",
  });
  expect(TeamInvitation.updateOne).toHaveBeenCalledWith(
    { _id: inviteId, status: "PENDING", expiresAt: { $gt: expect.any(Date) } },
    {
      $set: {
        status: "ACCEPTED",
        acceptedAt: expect.any(Date),
        acceptedByUserId: user.id,
      },
    },
    { session },
  );
  expect(WeddingMembership.create).toHaveBeenCalledWith(
    [{ userId: user.id, weddingId: String(weddingId), role: "MANAGER" }],
    { session },
  );
});
it.each([
  { status: "PENDING", expiresAt: new Date(0), code: "TOKEN_EXPIRED" },
  {
    status: "REVOKED",
    expiresAt: invite.expiresAt,
    code: "INVITATION_REVOKED",
  },
  {
    status: "ACCEPTED",
    expiresAt: invite.expiresAt,
    code: "INVITATION_ALREADY_ACCEPTED",
  },
])("refuses unusable invitations ($code)", async ({ code, ...fields }) => {
  vi.mocked(TeamInvitation.findOne).mockReturnValue(
    query({ ...invite, ...fields }) as never,
  );
  await expect(joinInvitation("hash", user)).rejects.toMatchObject({ code });
  expect(WeddingMembership.create).not.toHaveBeenCalled();
});
it("checks the email and the one-wedding rule before claiming a link", async () => {
  await expect(
    joinInvitation("hash", { ...user, email: "another@example.com" }),
  ).rejects.toMatchObject({ code: "INVITATION_EMAIL_MISMATCH" });
  vi.mocked(WeddingMembership.findOne).mockReturnValue(
    query({ weddingId: "d".repeat(24) }) as never,
  );
  await expect(joinInvitation("hash", user)).rejects.toMatchObject({
    code: "ALREADY_HAS_WEDDING",
  });
  expect(TeamInvitation.updateOne).not.toHaveBeenCalled();
});
it("lets a matching existing member return without changing their role", async () => {
  vi.mocked(TeamInvitation.findOne).mockReturnValue(
    query({ ...invite, status: "ACCEPTED" }) as never,
  );
  vi.mocked(WeddingMembership.findOne).mockReturnValue(
    query({ weddingId, role: "ADMIN" }) as never,
  );
  await expect(joinInvitation("hash", user)).resolves.toEqual({
    weddingId: String(weddingId),
    role: "ADMIN",
  });
  expect(WeddingMembership.create).not.toHaveBeenCalled();
});
it("exposes only invitation details and hides invitations for archived weddings", async () => {
  const result = await inspectInvitation("hash", null);
  expect(result).toMatchObject({
    state: "READY",
    invitation: { email: invite.email, role: invite.role },
  });
  expect(JSON.stringify(result)).not.toContain("private");
  expect(JSON.stringify(result)).not.toContain(String(weddingId));
  vi.mocked(Wedding.findOne).mockReturnValue(query(null) as never);
  await expect(inspectInvitation("hash", null)).resolves.toEqual({
    state: "UNAVAILABLE",
  });
});
it("scopes revocation to an active admin's wedding and a pending invitation", async () => {
  const actor = { userId: user.id, weddingId: String(weddingId) };
  await expect(revokeInvitation(actor, String(inviteId))).rejects.toMatchObject(
    { code: "FORBIDDEN" },
  );
  expect(TeamInvitation.updateOne).not.toHaveBeenCalled();
  vi.mocked(WeddingMembership.findOne).mockReturnValue(
    query({ _id: "admin" }) as never,
  );
  await revokeInvitation(actor, String(inviteId));
  expect(TeamInvitation.updateOne).toHaveBeenCalledWith(
    { _id: String(inviteId), weddingId: String(weddingId), status: "PENDING" },
    { $set: { status: "REVOKED" } },
    { session },
  );
});
