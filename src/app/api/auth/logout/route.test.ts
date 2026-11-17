import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { logoutSession } from "@/modules/auth/server/logout.service";
import { env } from "@/server/config/env";

vi.mock("@/modules/auth/server/logout.service", () => ({
  logoutSession: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
function request(origin = env.appUrl) {
  return new Request(`${env.appUrl}/api/auth/logout`, {
    method: "POST",
    headers: {
      origin,
      host: new URL(env.appUrl).host,
      cookie: `mmm_session=${"a".repeat(43)}`,
    },
  });
}
describe("logout endpoint", () => {
  it("invalidates the session before expiring the cookie", async () => {
    vi.mocked(logoutSession).mockResolvedValue(true);
    const response = await POST(request());
    expect(logoutSession).toHaveBeenCalledWith("a".repeat(43));
    expect(await response.json()).toEqual({ success: true });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("clears stale cookies while returning unauthorized", async () => {
    vi.mocked(logoutSession).mockResolvedValue(false);
    const response = await POST(request());
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
  it("preserves the cookie on database failure for retry", async () => {
    vi.mocked(logoutSession).mockRejectedValue(
      new Error("database unavailable"),
    );
    const response = await POST(request());
    expect(response.status).toBe(500);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
  it("rejects cross-origin logout before deleting sessions", async () => {
    const response = await POST(request("https://other.invalid"));
    expect(response.status).toBe(403);
    expect(logoutSession).not.toHaveBeenCalled();
  });
});
