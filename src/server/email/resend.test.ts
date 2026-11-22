import { afterEach, expect, it, vi } from "vitest";
import { sendTeamInvitation } from "./resend";
afterEach(() => vi.unstubAllGlobals());
const config = { from: "team@example.com", key: "test-key" };
const input = {
  email: "invite@example.com",
  url: "https://example.com/join/token",
  role: "Manager",
  wedding: "Ananya & Kabir",
  id: "invite-id",
};
it("sends a plain-text invitation using a per-invitation idempotency key", async () => {
  const fetch = vi.fn(
    async (_url: string, _init: RequestInit) =>
      new Response('{"id":"email-id"}', { status: 200 }),
  );
  vi.stubGlobal("fetch", fetch);
  await expect(sendTeamInvitation(config, input)).resolves.toEqual({
    ok: true,
  });
  const [url, request] = fetch.mock.calls[0];
  expect(url).toBe("https://api.resend.com/emails");
  expect(request.headers).toMatchObject({
    "Idempotency-Key": "wedding-team-invite/invite-id",
  });
  const body = JSON.parse(String(request.body));
  expect(body.to).toEqual([input.email]);
  expect(body.text).toContain(input.url);
  expect(body).not.toHaveProperty("html");
});
it("treats provider rejection and timeouts as unconfirmed sends", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockRejectedValueOnce(new Error("Timeout"));
  vi.stubGlobal("fetch", fetch);
  await expect(sendTeamInvitation(config, input)).resolves.toMatchObject({
    ok: false,
    message: expect.stringContaining("sending limit"),
  });
  await expect(sendTeamInvitation(config, input)).resolves.toMatchObject({
    ok: false,
    message: expect.stringContaining("connection"),
  });
});

it("explains the test sender restriction without exposing Resend’s raw error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json(
        {
          message:
            "You can only send testing emails to your own email address (private@example.com).",
        },
        { status: 403 },
      ),
    ),
  );
  const result = await sendTeamInvitation(
    { ...config, from: "onboarding@resend.dev" },
    input,
  );
  expect(result).toMatchObject({
    ok: false,
    message: expect.stringContaining("Resend account email"),
  });
  expect(JSON.stringify(result)).not.toContain("private@example.com");
});
