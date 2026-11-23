import { afterEach, expect, it, vi } from "vitest";
import { postRecovery } from "./recovery-request";

afterEach(() => vi.unstubAllGlobals());

it("requires a success acknowledgment from the recovery API", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response("<html>Sign in to continue</html>"))
    .mockResolvedValueOnce(Response.json({ success: true }));
  vi.stubGlobal("fetch", fetch);
  const request = { email: "priya@example.com" };
  await expect(postRecovery("forgot-password", request)).resolves.toBe(
    "INTERNAL_ERROR",
  );
  await expect(postRecovery("forgot-password", request)).resolves.toBeNull();
});

it("submits the reset secret only in a same-origin JSON request with redirects disabled", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      Response.json({ error: { code: "TOKEN_EXPIRED" } }, { status: 400 }),
    );
  vi.stubGlobal("fetch", fetch);
  const request = { token: "a".repeat(43), password: "my new passphrase" };
  await expect(postRecovery("reset-password", request)).resolves.toBe(
    "TOKEN_EXPIRED",
  );
  expect(fetch).toHaveBeenCalledWith(
    "/api/auth/reset-password",
    expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      redirect: "error",
      body: JSON.stringify(request),
    }),
  );
});
