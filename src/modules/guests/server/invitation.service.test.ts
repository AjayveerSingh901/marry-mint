import { beforeEach, expect, it, vi } from "vitest";
import { limitGuestRsvp } from "@/modules/auth/server/rate-limit";
import { ensureAuthStorage } from "@/modules/auth/server/storage";
import { checkRsvp, saveRsvp } from "./invitation.repository";
import { respondToInvitation } from "./invitation.service";

vi.mock("@/modules/auth/server/rate-limit", () => ({
  limitGuestRsvp: vi.fn(),
}));
vi.mock("@/modules/auth/server/storage", () => ({
  ensureAuthStorage: vi.fn(),
}));
vi.mock("./invitation.repository", () => ({
  checkRsvp: vi.fn(),
  saveRsvp: vi.fn(),
}));
const token = "a".repeat(43);
const attending = { status: "ATTENDING", attendingCount: 3 };
beforeEach(() => vi.resetAllMocks());
it.each([
  { status: "ATTENDING", attendingCount: 0 },
  { status: "NOT_ATTENDING", attendingCount: 1 },
  { ...attending, weddingId: "another" },
])("rejects invalid RSVP input before using any counters", async (input) => {
  await expect(respondToInvitation(token, input)).rejects.toMatchObject({
    code: "VALIDATION_ERROR",
  });
  expect(checkRsvp).not.toHaveBeenCalled();
  expect(limitGuestRsvp).not.toHaveBeenCalled();
});
it("checks the link and capacity before reserving rate-limit quota", async () => {
  vi.mocked(checkRsvp).mockRejectedValueOnce(new Error("unavailable"));
  await expect(respondToInvitation(token, attending)).rejects.toThrow(
    "unavailable",
  );
  expect(ensureAuthStorage).not.toHaveBeenCalled();
  expect(limitGuestRsvp).not.toHaveBeenCalled();
});
it("does not attempt an RSVP write if the request is over quota", async () => {
  vi.mocked(checkRsvp).mockResolvedValueOnce({
    id: "a".repeat(24),
    version: 2,
  });
  vi.mocked(limitGuestRsvp).mockRejectedValueOnce(new Error("over quota"));
  await expect(respondToInvitation(token, attending)).rejects.toThrow(
    "over quota",
  );
  expect(saveRsvp).not.toHaveBeenCalled();
});
