import { beforeEach, expect, it, vi } from "vitest";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { hashAuthValue } from "@/modules/auth/server/session";
import { getResendConfig, sendTeamInvitation } from "@/server/email/resend";
import { inviteMember, getTeamView } from "./team.service";
import {
  reserveInvitation,
  cancelFailedDelivery,
  listMembers,
  listPending,
} from "./team.repository";
vi.mock("@/modules/weddings/server/workspace-access", () => ({
  getPlanningWorkspace: vi.fn(),
}));
vi.mock("@/modules/auth/server/session", () => ({
  hashAuthValue: vi.fn(() => "hash"),
  getSessionUser: vi.fn(),
}));
vi.mock("@/server/email/resend", () => ({
  getResendConfig: vi.fn(),
  sendTeamInvitation: vi.fn(),
}));
vi.mock("./team.repository", () => ({
  reserveInvitation: vi.fn(),
  cancelFailedDelivery: vi.fn(),
  listMembers: vi.fn(async () => []),
  listPending: vi.fn(),
}));
const weddingId = "a".repeat(24);
const input = {
  role: "MANAGER",
  email: "person@example.com",
  expectedWeddingId: weddingId,
};
const workspace = {
  user: { id: "user" },
  wedding: { id: weddingId, role: "ADMIN" },
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlanningWorkspace).mockResolvedValue(workspace as never);
  vi.mocked(getResendConfig).mockReturnValue({
    key: "test",
    from: "test@example.com",
  });
  vi.mocked(reserveInvitation).mockResolvedValue({
    id: "invite",
    email: input.email,
    role: "MANAGER",
    status: "PENDING",
    expiresAt: "2030-01-01",
    weddingName: "Wedding",
  });
  vi.mocked(sendTeamInvitation).mockResolvedValue({ ok: true });
});
it("allows managers to see members and denies invitation reads and sends", async () => {
  vi.mocked(getPlanningWorkspace).mockResolvedValue({
    ...workspace,
    wedding: { ...workspace.wedding, role: "MANAGER" },
  } as never);
  await expect(getTeamView("session", 1)).resolves.toMatchObject({
    members: [],
    pending: null,
  });
  await expect(inviteMember("session", input)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  expect(listMembers).toHaveBeenCalledWith(weddingId);
  expect(listPending).not.toHaveBeenCalled();
  expect(sendTeamInvitation).not.toHaveBeenCalled();
});
it("sends the link with the raw token only to the email adapter and stores the hash", async () => {
  const invite = await inviteMember("session", input);
  const token = vi.mocked(hashAuthValue).mock.calls[0]?.[1];
  expect(token).toMatch(/^[\w-]{43}$/);
  expect(reserveInvitation).toHaveBeenCalledWith(
    { userId: "user", weddingId },
    { email: input.email, role: "MANAGER", tokenHash: "hash" },
  );
  expect(sendTeamInvitation).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      url: expect.stringContaining(`/join/${token}`),
      email: input.email,
    }),
  );
  expect(JSON.stringify(invite)).not.toContain(token);
});
it("cancels the reserved link when email cannot be confirmed", async () => {
  vi.mocked(sendTeamInvitation).mockResolvedValue({
    ok: false,
    message: "Resend refused this send.",
  });
  vi.mocked(cancelFailedDelivery).mockResolvedValue(true);
  await expect(inviteMember("session", input)).rejects.toMatchObject({
    code: "EMAIL_DELIVERY_FAILED",
    message: "Resend refused this send. This link was canceled.",
  });
  expect(cancelFailedDelivery).toHaveBeenCalledWith(weddingId, "invite");
});
it("rejects a stale invitation form before reserving or sending", async () => {
  await expect(
    inviteMember("session", { ...input, expectedWeddingId: "b".repeat(24) }),
  ).rejects.toMatchObject({ code: "WEDDING_CHANGED" });
  expect(reserveInvitation).not.toHaveBeenCalled();
});
