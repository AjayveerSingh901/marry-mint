import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getSessionUser,
  hashAuthValue,
  newSession,
  SESSION_MAX_AGE,
  sessionCookieOptions,
} from "./session";
import { Session, User } from "./models";
import { ensureAuthStorage } from "./storage";

vi.mock("./models", () => ({
  Session: { findOne: vi.fn() },
  User: { findById: vi.fn() },
}));
vi.mock("./storage", () => ({ ensureAuthStorage: vi.fn() }));
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
});
afterEach(() => vi.unstubAllEnvs());

describe("registration sessions", () => {
  it("uses unique random tokens, HMAC hashes, and fixed seven-day expiry", () => {
    const now = new Date("2026-11-17T00:00:00Z");
    const first = newSession(now);
    const second = newSession(now);
    expect(first.token).toMatch(/^[\w-]{43}$/);
    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toBe(hashAuthValue("session", first.token));
    expect(hashAuthValue("signup-email", first.token)).not.toBe(
      first.tokenHash,
    );
    expect(first.expiresAt.getTime() - now.getTime()).toBe(
      SESSION_MAX_AGE * 1000,
    );
  });

  it.each([undefined, "", "malformed"])(
    "rejects invalid cookie tokens before database access",
    async (token) => {
      expect(await getSessionUser(token)).toBeNull();
      expect(ensureAuthStorage).not.toHaveBeenCalled();
    },
  );

  it("enforces expiry in the query independently of TTL cleanup", async () => {
    const now = new Date();
    vi.mocked(Session.findOne).mockReturnValue({
      lean: async () => null,
    } as never);
    expect(await getSessionUser("a".repeat(43), now)).toBeNull();
    expect(Session.findOne).toHaveBeenCalledWith({
      tokenHash: expect.any(String),
      expiresAt: { $gt: now },
    });
    expect(User.findById).not.toHaveBeenCalled();
  });

  it("returns a safe user DTO for a valid session", async () => {
    vi.mocked(Session.findOne).mockReturnValue({
      lean: async () => ({ userId: "user-id" }),
    } as never);
    vi.mocked(User.findById).mockReturnValue({
      select: () => ({
        lean: async () => ({
          _id: "user-id",
          name: "Priya",
          email: "priya@example.com",
          passwordHash: "secret",
        }),
      }),
    } as never);
    expect(await getSessionUser("a".repeat(43))).toEqual({
      id: "user-id",
      name: "Priya",
      email: "priya@example.com",
    });
  });

  it("uses secure HttpOnly same-site cookies in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(sessionCookieOptions(new Date())).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 604800,
    });
  });

  it("rejects a session issued from old credentials after a password reset", async () => {
    vi.mocked(Session.findOne).mockReturnValue({
      lean: async () => ({ userId: "user-id", passwordVersion: 2 }),
    } as never);
    const lean = vi.fn().mockResolvedValue({
      _id: "user-id",
      name: "Priya",
      email: "priya@example.com",
      passwordVersion: 3,
    });
    vi.mocked(User.findById).mockReturnValue({
      select: () => ({ lean }),
    } as never);
    expect(await getSessionUser("a".repeat(43))).toBeNull();
    lean.mockResolvedValueOnce({
      _id: "user-id",
      name: "Priya",
      email: "priya@example.com",
      passwordVersion: 2,
    });
    expect(await getSessionUser("a".repeat(43))).toHaveProperty(
      "id",
      "user-id",
    );
  });
});
