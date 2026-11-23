import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loginAccount } from "./login.service";
import {
  findCredentials,
  createLoginSession,
} from "./authentication.repository";
import { verifyLoginPassword } from "./password";
import { limitLogin } from "./rate-limit";
import { ensureAuthStorage } from "./storage";
import { findWeddingForUser } from "@/modules/weddings/server/wedding.repository";

vi.mock("@/modules/weddings/server/wedding.repository", () => ({
  findWeddingForUser: vi.fn(),
}));

vi.mock("./authentication.repository", () => ({
  findCredentials: vi.fn(),
  createLoginSession: vi.fn(),
}));
vi.mock("./password", () => ({ verifyLoginPassword: vi.fn() }));
vi.mock("./rate-limit", () => ({ limitLogin: vi.fn() }));
vi.mock("./storage", () => ({ ensureAuthStorage: vi.fn() }));
const input = { email: "Priya@example.com", password: " existing password " };
const user = {
  _id: "user-id",
  name: "Priya",
  email: "priya@example.com",
  passwordHash: "encoded-hash",
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
  vi.mocked(findCredentials).mockResolvedValue(user as never);
  vi.mocked(verifyLoginPassword).mockResolvedValue(true);
});
afterEach(() => vi.unstubAllEnvs());

describe("working sign in", () => {
  it("reports an existing wedding from current membership on sign in", async () => {
    vi.mocked(findWeddingForUser).mockResolvedValue({ id: "wedding" } as never);
    expect((await loginAccount(input)).hasWedding).toBe(true);
    expect(findWeddingForUser).toHaveBeenCalledWith("user-id");
  });
  it("normalizes lookup email, verifies the exact password, and creates a fresh hashed session", async () => {
    const result = await loginAccount(input);
    expect(findCredentials).toHaveBeenCalledWith("priya@example.com");
    expect(verifyLoginPassword).toHaveBeenCalledWith(
      user.passwordHash,
      input.password,
    );
    expect(createLoginSession).toHaveBeenCalledWith(user._id, {
      tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      expiresAt: expect.any(Date),
      passwordVersion: 0,
    });
    expect(result.user).toEqual({
      id: "user-id",
      name: "Priya",
      email: "priya@example.com",
    });
    expect(result.token).toMatch(/^[\w-]{43}$/);
    expect(JSON.stringify(result)).not.toContain(user.passwordHash);
  });
  it("gives the same generic error for unknown email and wrong password", async () => {
    vi.mocked(findCredentials).mockResolvedValueOnce(null);
    vi.mocked(verifyLoginPassword).mockResolvedValue(false);
    await expect(loginAccount(input)).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
      status: 401,
    });
    expect(verifyLoginPassword).toHaveBeenCalledWith(undefined, input.password);
    await expect(loginAccount(input)).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
      status: 401,
    });
    expect(createLoginSession).not.toHaveBeenCalled();
  });
  it("validates before database access", async () => {
    await expect(
      loginAccount({ ...input, email: "invalid" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(ensureAuthStorage).not.toHaveBeenCalled();
  });
  it("rate limits before password verification", async () => {
    vi.mocked(limitLogin).mockRejectedValue(new Error("rate limit"));
    await expect(loginAccount(input)).rejects.toThrow("rate limit");
    expect(verifyLoginPassword).not.toHaveBeenCalled();
  });
  it("fails sign-in when session persistence fails", async () => {
    vi.mocked(createLoginSession).mockRejectedValue(
      new Error("database unavailable"),
    );
    await expect(loginAccount(input)).rejects.toThrow("database unavailable");
  });
});
