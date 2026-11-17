import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { registerAccount } from "@/modules/auth/server/registration.service";
import { AppError } from "@/server/http/errors";
import { env } from "@/server/config/env";

vi.mock("@/modules/auth/server/registration.service", () => ({
  registerAccount: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());

function request(origin = env.appUrl) {
  return new Request(`${env.appUrl}/api/auth/signup`, {
    method: "POST",
    headers: {
      origin,
      host: new URL(env.appUrl).host,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: "Priya",
      email: "priya@example.com",
      password: "a lovely wedding day",
    }),
  });
}

describe("signup REST endpoint", () => {
  it("returns the documented DTO and keeps the raw session token in an HttpOnly cookie", async () => {
    const user = { id: "id", name: "Priya", email: "priya@example.com" };
    vi.mocked(registerAccount).mockResolvedValue({
      user,
      hasWedding: false,
      token: "private-session-token",
      expiresAt: new Date(Date.now() + 604800000),
    });
    const response = await POST(request());
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      data: { user, hasWedding: false },
    });
    expect(response.headers.get("set-cookie")).toMatch(
      /mmm_session=private-session-token;.*HttpOnly.*SameSite=lax/i,
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("rejects cross-origin requests before registration", async () => {
    expect((await POST(request("https://other.invalid"))).status).toBe(403);
    expect(registerAccount).not.toHaveBeenCalled();
  });
  it("returns duplicate-email errors without setting a session cookie", async () => {
    vi.mocked(registerAccount).mockRejectedValue(
      new AppError(
        "EMAIL_ALREADY_EXISTS",
        "An account with this email already exists.",
        409,
      ),
    );
    const response = await POST(request());
    expect(response.status).toBe(409);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
  it("redacts internal database and credential errors", async () => {
    vi.mocked(registerAccount).mockRejectedValue(
      new Error("mongodb://private-password@host"),
    );
    const response = await POST(request());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("private-password");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
