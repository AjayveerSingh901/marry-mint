import { expect, it } from "vitest";
import {
  invitationAuthPath,
  inviteInput,
  readInviteFragment,
} from "./contracts";
it("carries only a well-formed invitation in the auth fragment", () => {
  const token = "a".repeat(43);
  expect(invitationAuthPath("/login", token)).toBe(
    `/login#member-invite=${token}`,
  );
  expect(readInviteFragment(`#member-invite=${token}`)).toBe(token);
  for (const fragment of [
    "#member-invite=//example.com",
    "#member-invite=%2Fapp",
    `#member-invite=${token}&next=/app`,
  ])
    expect(readInviteFragment(fragment)).toBeNull();
});
it("requires a supported role and prevents callers choosing the tenant", () => {
  const input = {
    email: "invite@example.com",
    role: "MANAGER",
    expectedWeddingId: "a".repeat(24),
  };
  expect(inviteInput.safeParse(input).success).toBe(true);
  expect(inviteInput.safeParse({ ...input, role: "OWNER" }).success).toBe(
    false,
  );
  expect(
    inviteInput.safeParse({ ...input, weddingId: "a".repeat(24) }).success,
  ).toBe(false);
});
