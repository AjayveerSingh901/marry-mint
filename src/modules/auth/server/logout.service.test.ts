import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logoutSession } from "./logout.service";
import { deleteSessionByHash } from "./authentication.repository";
import { ensureAuthStorage } from "./storage";

vi.mock("./authentication.repository", () => ({
  deleteSessionByHash: vi.fn(),
}));
vi.mock("./storage", () => ({ ensureAuthStorage: vi.fn() }));
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
});
afterEach(() => vi.unstubAllEnvs());

describe("working sign out", () => {
  it.each([undefined, "", "invalid"])(
    "rejects invalid cookies before database work",
    async (token) => {
      expect(await logoutSession(token)).toBe(false);
      expect(ensureAuthStorage).not.toHaveBeenCalled();
    },
  );
  it("deletes the current session by hash", async () => {
    vi.mocked(deleteSessionByHash).mockResolvedValue({
      expiresAt: new Date(Date.now() + 60000),
    } as never);
    expect(await logoutSession("a".repeat(43))).toBe(true);
    expect(deleteSessionByHash).toHaveBeenCalledWith(
      expect.stringMatching(/^[a-f0-9]{64}$/),
    );
  });
  it("treats expired sessions as unauthorized after deletion", async () => {
    vi.mocked(deleteSessionByHash).mockResolvedValue({
      expiresAt: new Date(0),
    } as never);
    expect(await logoutSession("a".repeat(43))).toBe(false);
  });
  it("propagates deletion failures so logout can be retried", async () => {
    vi.mocked(deleteSessionByHash).mockRejectedValue(
      new Error("database unavailable"),
    );
    await expect(logoutSession("a".repeat(43))).rejects.toThrow(
      "database unavailable",
    );
  });
});
