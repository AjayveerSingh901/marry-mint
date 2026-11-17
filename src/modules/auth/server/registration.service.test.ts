import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerAccount } from "./registration.service";
import { emailExists, persistRegistration } from "./registration.repository";
import { ensureAuthStorage } from "./storage";
import { limitSignup } from "./rate-limit";
import { hash } from "argon2";

vi.mock("./registration.repository", () => ({
  emailExists: vi.fn(),
  persistRegistration: vi.fn(),
}));
vi.mock("./storage", () => ({ ensureAuthStorage: vi.fn() }));
vi.mock("./rate-limit", () => ({ limitSignup: vi.fn() }));
vi.mock("argon2", () => ({ argon2id: 2, hash: vi.fn() }));

const input = {
  name: "Priya Sharma",
  email: "Priya@example.com",
  password: "a lovely wedding day",
};
const user = { id: "user-id", name: input.name, email: input.email };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SESSION_SECRET", "a".repeat(64));
  vi.mocked(emailExists).mockResolvedValue(false);
  vi.mocked(persistRegistration).mockResolvedValue(user);
  vi.mocked(hash).mockResolvedValue("encoded-password-hash");
});
afterEach(() => vi.unstubAllEnvs());

describe("account registration", () => {
  it("validates before touching storage or hashing", async () => {
    await expect(
      registerAccount({ ...input, password: "short" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
    expect(ensureAuthStorage).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
  });

  it("requires a valid session secret before database work", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    await expect(registerAccount(input)).rejects.toThrow("SESSION_SECRET");
    expect(ensureAuthStorage).not.toHaveBeenCalled();
  });

  it("hashes the exact password, normalizes lookup email, and persists a hashed session", async () => {
    const result = await registerAccount({
      ...input,
      password: ` ${input.password} `,
    });
    expect(limitSignup).toHaveBeenCalledWith("priya@example.com");
    expect(emailExists).toHaveBeenCalledWith("priya@example.com");
    expect(hash).toHaveBeenCalledWith(
      ` ${input.password} `,
      expect.objectContaining({ type: 2, memoryCost: 65536, timeCost: 3 }),
    );
    expect(persistRegistration).toHaveBeenCalledWith(
      expect.objectContaining({ email: input.email }),
      "encoded-password-hash",
      {
        tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        expiresAt: expect.any(Date),
      },
    );
    expect(
      JSON.stringify(vi.mocked(persistRegistration).mock.calls[0][2]),
    ).not.toContain(result.token);
    expect(result).toMatchObject({
      user,
      hasWedding: false,
      token: expect.stringMatching(/^[\w-]{43}$/),
    });
  });

  it("rejects existing email before expensive password hashing", async () => {
    vi.mocked(emailExists).mockResolvedValue(true);
    await expect(registerAccount(input)).rejects.toMatchObject({
      code: "EMAIL_ALREADY_EXISTS",
      status: 409,
    });
    expect(hash).not.toHaveBeenCalled();
    expect(persistRegistration).not.toHaveBeenCalled();
  });

  it("maps a concurrent unique-email conflict to the documented error", async () => {
    vi.mocked(persistRegistration).mockRejectedValue({
      code: 11000,
      keyPattern: { emailNormalized: 1 },
    });
    await expect(registerAccount(input)).rejects.toMatchObject({
      code: "EMAIL_ALREADY_EXISTS",
      status: 409,
    });
  });

  it("propagates transaction failures without returning session credentials", async () => {
    vi.mocked(persistRegistration).mockRejectedValue(
      new Error("transaction failed"),
    );
    await expect(registerAccount(input)).rejects.toThrow("transaction failed");
  });

  it("stops before hashing when rate limiting fails", async () => {
    vi.mocked(limitSignup).mockRejectedValue(new Error("rate limit"));
    await expect(registerAccount(input)).rejects.toThrow("rate limit");
    expect(hash).not.toHaveBeenCalled();
  });
});
