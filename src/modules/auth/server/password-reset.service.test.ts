import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getResendConfig, sendPasswordReset } from "@/server/email/resend";
import { AppError } from "@/server/http/errors";
import { hashPassword } from "./password";
import {
  assertResetTokenUsable,
  consumeResetToken,
  createResetToken,
  findResetAccount,
} from "./password-reset.repository";
import {
  checkPasswordReset,
  deliverPasswordReset,
  preparePasswordResetRequest,
  resetPassword,
} from "./password-reset.service";
import {
  limitInvalidPasswordResetAttempt,
  limitPasswordResetAttempt,
  limitPasswordResetRequest,
} from "./rate-limit";
import { hashAuthValue } from "./session";

vi.mock("@/server/email/resend", () => ({
  getResendConfig: vi.fn(),
  sendPasswordReset: vi.fn(),
}));
vi.mock("./password", () => ({ hashPassword: vi.fn() }));
vi.mock("./storage", () => ({ ensureAuthStorage: vi.fn() }));
vi.mock("./rate-limit", () => ({
  limitPasswordResetRequest: vi.fn(),
  limitPasswordResetAttempt: vi.fn(),
  limitInvalidPasswordResetAttempt: vi.fn(),
}));
vi.mock("./password-reset.repository", () => ({
  findResetAccount: vi.fn(),
  createResetToken: vi.fn(),
  assertResetTokenUsable: vi.fn(),
  consumeResetToken: vi.fn(),
  invalidResetLink: () => new AppError("INVALID_TOKEN", "Invalid link.", 400),
}));

const token = "c".repeat(43);
const password = " new passphrase 🪷 ";
const account = {
  _id: "user-id",
  email: "Priya@example.com",
  passwordVersion: 2,
};
const now = new Date("2026-11-23T10:00:00Z");

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
  vi.mocked(getResendConfig).mockReturnValue({
    key: "test",
    from: "team@example.com",
  });
  vi.mocked(sendPasswordReset).mockResolvedValue({ ok: true });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("password recovery", () => {
  it("validates and rate limits a normalized email without looking up the account", async () => {
    await expect(
      preparePasswordResetRequest({ email: " Priya@example.com " }),
    ).resolves.toBe("priya@example.com");
    expect(limitPasswordResetRequest).toHaveBeenCalledWith("priya@example.com");
    expect(findResetAccount).not.toHaveBeenCalled();
    await expect(
      preparePasswordResetRequest({ email: "invalid" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("does not create or email a token for an unknown account", async () => {
    vi.mocked(findResetAccount).mockResolvedValue(null);
    await deliverPasswordReset("unknown@example.com");
    expect(createResetToken).not.toHaveBeenCalled();
    expect(sendPasswordReset).not.toHaveBeenCalled();
  });

  it("emails a 30-minute token and persists only its purpose-specific hash", async () => {
    vi.mocked(findResetAccount).mockResolvedValue(account as never);
    vi.mocked(createResetToken).mockResolvedValue({ _id: "reset-id" } as never);
    await deliverPasswordReset("priya@example.com");
    const [, email] = vi.mocked(sendPasswordReset).mock.calls[0];
    const link = new URL(email.url);
    const raw = new URLSearchParams(link.hash.slice(1)).get("token") ?? "";
    expect(email.email).toBe("Priya@example.com");
    expect(link.pathname).toBe("/reset-password");
    expect(link.search).toBe("");
    expect(raw).toMatch(/^[\w-]{43}$/);
    expect(createResetToken).toHaveBeenCalledWith({
      userId: account._id,
      passwordVersion: 2,
      tokenHash: hashAuthValue("password-reset", raw),
      expiresAt: new Date(now.getTime() + 30 * 60_000),
    });
  });

  it("does not expose provider failure details from background delivery", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(findResetAccount).mockResolvedValue(account as never);
    vi.mocked(createResetToken).mockResolvedValue({ _id: "reset-id" } as never);
    vi.mocked(sendPasswordReset).mockRejectedValue(
      new Error("private provider details"),
    );
    await expect(
      deliverPasswordReset("priya@example.com"),
    ).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "Marry Mint password reset email could not be sent.",
    );
  });

  it("checks links without consuming them and passes the exact new passphrase to hashing", async () => {
    const tokenHash = hashAuthValue("password-reset", token);
    await checkPasswordReset({ token });
    expect(assertResetTokenUsable).toHaveBeenCalledWith(tokenHash);
    expect(consumeResetToken).not.toHaveBeenCalled();
    vi.mocked(hashPassword).mockResolvedValue("encoded password hash");
    await resetPassword({ token, password });
    expect(hashPassword).toHaveBeenCalledWith(password);
    expect(consumeResetToken).toHaveBeenCalledWith(
      tokenHash,
      "encoded password hash",
    );
  });

  it("rejects expired and malformed links before hashing a password", async () => {
    vi.mocked(assertResetTokenUsable).mockRejectedValue(
      new AppError("TOKEN_EXPIRED", "Expired.", 400),
    );
    await expect(resetPassword({ token, password })).rejects.toMatchObject({
      code: "TOKEN_EXPIRED",
    });
    await expect(
      resetPassword({ token: "invalid", password }),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
    expect(hashPassword).not.toHaveBeenCalled();
    expect(limitPasswordResetAttempt).not.toHaveBeenCalled();
    expect(limitInvalidPasswordResetAttempt).toHaveBeenCalledExactlyOnceWith(
      "reset",
    );
  });

  it.each([
    { action: "check", recover: () => checkPasswordReset({ token }) },
    { action: "reset", recover: () => resetPassword({ token, password }) },
  ] as const)(
    "charges the $action quota only after validating the link",
    async ({ action, recover }) => {
      vi.mocked(assertResetTokenUsable).mockRejectedValueOnce(
        new AppError("INVALID_TOKEN", "Invalid link.", 400),
      );
      vi.mocked(limitInvalidPasswordResetAttempt).mockRejectedValueOnce(
        new AppError("RATE_LIMITED", "Too many reset attempts.", 429),
      );
      await expect(recover()).rejects.toMatchObject({ status: 429 });
      expect(limitInvalidPasswordResetAttempt).toHaveBeenCalledExactlyOnceWith(
        action,
      );
      expect(limitPasswordResetAttempt).not.toHaveBeenCalled();
      expect(hashPassword).not.toHaveBeenCalled();

      await expect(recover()).resolves.toBeUndefined();
      const tokenHash = hashAuthValue("password-reset", token);
      expect(limitPasswordResetAttempt).toHaveBeenCalledExactlyOnceWith(
        tokenHash,
        action,
      );
      expect(
        vi.mocked(assertResetTokenUsable).mock.invocationCallOrder[1],
      ).toBeLessThan(
        vi.mocked(limitPasswordResetAttempt).mock.invocationCallOrder[0],
      );
    },
  );

  it("preserves storage errors without charging either quota", async () => {
    vi.mocked(assertResetTokenUsable).mockRejectedValue(
      new Error("Storage unavailable"),
    );
    await expect(checkPasswordReset({ token })).rejects.toThrow(
      "Storage unavailable",
    );
    expect(limitInvalidPasswordResetAttempt).not.toHaveBeenCalled();
    expect(limitPasswordResetAttempt).not.toHaveBeenCalled();
  });
});
