import { beforeEach, describe, expect, it, vi } from "vitest";
import { after } from "next/server";
import {
  deliverPasswordReset,
  preparePasswordResetRequest,
} from "@/modules/auth/server/password-reset.service";
import { env } from "@/server/config/env";
import { POST } from "./route";

vi.mock("next/server", async (load) => ({
  ...(await load<typeof import("next/server")>()),
  after: vi.fn(),
}));
vi.mock("@/modules/auth/server/password-reset.service", () => ({
  preparePasswordResetRequest: vi.fn(),
  deliverPasswordReset: vi.fn(),
}));

function request(email: string, origin = env.appUrl) {
  return new Request(new URL("/api/auth/forgot-password", env.appUrl), {
    method: "POST",
    headers: {
      Origin: origin,
      Host: new URL(env.appUrl).host,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
}

beforeEach(() => vi.resetAllMocks());

describe("forgot password endpoint", () => {
  it("acknowledges the request before running account lookup and delivery", async () => {
    vi.mocked(preparePasswordResetRequest).mockResolvedValue(
      "priya@example.com",
    );
    const response = await POST(request("Priya@example.com"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ success: true });
    expect(deliverPasswordReset).not.toHaveBeenCalled();
    const callback = vi.mocked(after).mock.calls[0][0];
    if (typeof callback !== "function")
      throw new Error("Expected a deferred callback.");
    await callback();
    expect(deliverPasswordReset).toHaveBeenCalledWith("priya@example.com");
  });

  it("rejects cross-origin requests without scheduling delivery", async () => {
    const response = await POST(
      request("priya@example.com", "https://other.example"),
    );
    expect(response.status).toBe(403);
    expect(preparePasswordResetRequest).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });
});
