import { beforeEach, describe, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import {
  consumeResetToken,
  assertResetTokenUsable,
} from "./password-reset.repository";

const mocks = vi.hoisted(() => {
  const session = {};
  return {
    session,
    transaction: vi.fn((operation: (session: object) => Promise<void>) =>
      operation(session),
    ),
    findToken: vi.fn(),
    claimToken: vi.fn(),
    updateUser: vi.fn(),
    exists: vi.fn(),
    deleteSessions: vi.fn(),
  };
});

vi.mock("./models", () => ({
  PasswordReset: {
    findOne: mocks.findToken,
    findOneAndUpdate: mocks.claimToken,
  },
  Session: { deleteMany: mocks.deleteSessions },
  User: { updateOne: mocks.updateUser, exists: mocks.exists },
}));
vi.mock("./storage", () => ({
  ensureAuthStorage: async () => ({
    connection: { transaction: mocks.transaction },
  }),
}));

const userId = new Types.ObjectId();
const token = { userId, passwordVersion: 0, expiresAt: new Date("2099-01-01") };
const tokenHash = "a".repeat(64);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.claimToken.mockReturnValue({ lean: async () => token });
  mocks.updateUser.mockResolvedValue({ matchedCount: 1 });
});

describe("password reset persistence", () => {
  it("claims an unused token, updates a legacy account, and deletes sessions in one transaction", async () => {
    await consumeResetToken(tokenHash, "new hash");
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.claimToken).toHaveBeenCalledWith(
      { tokenHash, usedAt: null, expiresAt: { $gt: expect.any(Date) } },
      { $set: { usedAt: expect.any(Date) } },
      { session: mocks.session },
    );
    expect(mocks.updateUser).toHaveBeenCalledWith(
      { _id: userId, passwordVersion: { $in: [0, null] } },
      { $set: { passwordHash: "new hash" }, $inc: { passwordVersion: 1 } },
      { session: mocks.session },
    );
    expect(mocks.deleteSessions).toHaveBeenCalledWith(
      { userId },
      { session: mocks.session },
    );
  });

  it("rejects a replay after the token is already used", async () => {
    mocks.claimToken.mockReturnValue({ lean: async () => null });
    mocks.findToken.mockReturnValue({
      session: () => ({ lean: async () => ({ ...token, usedAt: new Date() }) }),
    });
    await expect(
      consumeResetToken(tokenHash, "new hash"),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
    expect(mocks.updateUser).not.toHaveBeenCalled();
    expect(mocks.deleteSessions).not.toHaveBeenCalled();
  });

  it("aborts the transaction when another reset has changed the account version", async () => {
    mocks.updateUser.mockResolvedValue({ matchedCount: 0 });
    await expect(
      consumeResetToken(tokenHash, "new hash"),
    ).rejects.toMatchObject({ code: "INVALID_TOKEN" });
    expect(mocks.deleteSessions).not.toHaveBeenCalled();
  });

  it("rejects an expired token even while it still exists in the database", async () => {
    mocks.findToken.mockReturnValue({
      lean: async () => ({ ...token, expiresAt: new Date(0) }),
    });
    await expect(assertResetTokenUsable(tokenHash)).rejects.toMatchObject({
      code: "TOKEN_EXPIRED",
    });
    expect(mocks.exists).not.toHaveBeenCalled();
  });
});
