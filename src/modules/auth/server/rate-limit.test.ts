import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  limitInvalidPasswordResetAttempt,
  limitPasswordResetAttempt,
  limitSignup,
  limitLogin,
} from "./rate-limit";

const { findCounter } = vi.hoisted(() => ({ findCounter: vi.fn() }));
vi.mock("./models", () => ({
  AuthRateLimit: { findOneAndUpdate: findCounter },
  Session: {},
  User: {},
}));
const counts = new Map<string, number>();
const now = new Date("2026-11-17T12:00:00Z");
beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
  counts.clear();
  findCounter.mockReset().mockImplementation(({ _id }: { _id: string }) => ({
    lean: async () => {
      const count = (counts.get(_id) ?? 0) + 1;
      counts.set(_id, count);
      return { count };
    },
  }));
});
afterEach(() => vi.unstubAllEnvs());

describe("shared authentication rate counters", () => {
  it.each([
    { flow: "signup", emailLimit: 5, limiter: limitSignup },
    { flow: "login", emailLimit: 10, limiter: limitLogin },
  ])(
    "preserves the $flow shared quota when a throttled email sends concurrent retries",
    async ({ flow, emailLimit, limiter }) => {
      const globalKey = `${flow}-global:${Math.floor(now.getTime() / 60_000)}`;
      for (let index = 0; index < emailLimit; index++) {
        await limiter("throttled@example.com", now);
      }
      const results = await Promise.allSettled(
        Array.from({ length: 80 }, () => limiter("throttled@example.com", now)),
      );
      for (const result of results) {
        expect(result.status).toBe("rejected");
        if (result.status === "rejected") {
          expect(result.reason).toMatchObject({
            code: "RATE_LIMITED",
            status: 429,
          });
        }
      }
      expect(counts.get(globalKey)).toBe(emailLimit);
      await expect(
        limiter("unrelated@example.com", now),
      ).resolves.toBeUndefined();
      expect(counts.get(globalKey)).toBe(emailLimit + 1);
    },
  );

  it("limits sign-in attempts independently of signup", async () => {
    for (let i = 0; i < 10; i++) await limitLogin("priya@example.com", now);
    await expect(limitLogin("priya@example.com", now)).rejects.toMatchObject({
      status: 429,
    });
    await expect(
      limitSignup("priya@example.com", now),
    ).resolves.toBeUndefined();
  });
  it("limits an email to five attempts per fixed fifteen-minute window", async () => {
    for (let i = 0; i < 5; i++) await limitSignup("priya@example.com", now);
    await expect(limitSignup("priya@example.com", now)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });
    await expect(
      limitSignup("priya@example.com", new Date(now.getTime() + 900000)),
    ).resolves.toBeUndefined();
    expect(JSON.stringify(findCounter.mock.calls)).not.toContain(
      "priya@example.com",
    );
  });

  it("applies a sixty-attempt global ceiling across different emails concurrently", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 61 }, (_, index) =>
        limitSignup(`${index}@example.com`, now),
      ),
    );
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(60);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
  });

  it("retries a counter-creation race by incrementing the existing row", async () => {
    findCounter.mockImplementationOnce(() => ({
      lean: async () => {
        throw { code: 11000 };
      },
    }));
    await expect(
      limitSignup("priya@example.com", now),
    ).resolves.toBeUndefined();
    expect(findCounter.mock.calls[1][2]).toEqual({ returnDocument: "after" });
  });

  it.each(["check", "reset"] as const)(
    "keeps the %s quota for usable links independent of an exhausted invalid-link quota",
    async (action) => {
      const window = Math.floor(now.getTime() / 60_000);
      counts.set(`password-reset-${action}-invalid-global:${window}`, 60);
      await expect(
        limitInvalidPasswordResetAttempt(action, now),
      ).rejects.toMatchObject({ status: 429 });
      await expect(
        limitPasswordResetAttempt("a".repeat(64), action, now),
      ).resolves.toBeUndefined();
      expect(counts.get(`password-reset-${action}-global:${window}`)).toBe(1);
    },
  );

  it("fails closed when shared counters are unavailable", async () => {
    findCounter.mockImplementationOnce(() => ({
      lean: async () => {
        throw new Error("database unavailable");
      },
    }));
    await expect(limitSignup("priya@example.com", now)).rejects.toThrow(
      "database unavailable",
    );
  });
});
