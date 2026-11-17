import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { loginAccount } from "@/modules/auth/server/login.service";
import { AppError } from "@/server/http/errors";
import { env } from "@/server/config/env";

vi.mock("@/modules/auth/server/login.service", () => ({
  loginAccount: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
function request(origin = env.appUrl) {
  return new Request(`${env.appUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      origin,
      host: new URL(env.appUrl).host,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email: "priya@example.com",
      password: "existing passphrase",
    }),
  });
}
describe("login endpoint", () => {
  it("sets the session cookie and returns a safe user DTO", async () => {
    const user = { id: "id", name: "Priya", email: "priya@example.com" };
    vi.mocked(loginAccount).mockResolvedValue({
      user,
      hasWedding: false,
      token: "session-token",
      expiresAt: new Date(Date.now() + 604800000),
    });
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { user, hasWedding: false },
    });
    expect(response.headers.get("set-cookie")).toMatch(
      /mmm_session=session-token;.*HttpOnly.*SameSite=lax/i,
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("returns a generic credentials error without setting a cookie", async () => {
    vi.mocked(loginAccount).mockRejectedValue(
      new AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401),
    );
    const response = await POST(request());
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      },
    });
    expect(response.headers.get("set-cookie")).toBeNull();
  });
  it("rejects cross-origin requests before authentication", async () => {
    expect((await POST(request("https://other.invalid"))).status).toBe(403);
    expect(loginAccount).not.toHaveBeenCalled();
  });
  it("redacts internal errors", async () => {
    vi.mocked(loginAccount).mockRejectedValue(
      new Error("private credential detail"),
    );
    const response = await POST(request());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("private credential detail");
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
