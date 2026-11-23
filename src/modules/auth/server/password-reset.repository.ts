import "server-only";

import type { Types } from "mongoose";
import { AppError } from "@/server/http/errors";
import { PasswordReset, Session, User } from "./models";
import { ensureAuthStorage } from "./storage";

function accountVersion(userId: Types.ObjectId, passwordVersion: number) {
  return {
    _id: userId,
    // Users created before password resets have an implicit version of zero.
    passwordVersion:
      passwordVersion === 0 ? { $in: [0, null] } : passwordVersion,
  };
}

export function invalidResetLink() {
  return new AppError(
    "INVALID_TOKEN",
    "This reset link is no longer valid.",
    400,
  );
}

function tokenError(
  token: { usedAt?: Date | null; expiresAt: Date } | null,
  now: Date,
) {
  if (!token || token.usedAt) return invalidResetLink();
  if (token.expiresAt <= now)
    return new AppError("TOKEN_EXPIRED", "This reset link has expired.", 400);
  return null;
}

export async function findResetAccount(emailNormalized: string) {
  return User.findOne({ emailNormalized })
    .select("_id email passwordVersion")
    .lean();
}

export async function createResetToken(input: {
  userId: Types.ObjectId;
  tokenHash: string;
  passwordVersion: number;
  expiresAt: Date;
}) {
  return PasswordReset.create(input);
}

export async function assertResetTokenUsable(tokenHash: string) {
  const token = await PasswordReset.findOne({ tokenHash }).lean();
  const error = tokenError(token, new Date());
  if (error) throw error;
  if (
    !token ||
    !(await User.exists(accountVersion(token.userId, token.passwordVersion)))
  )
    throw invalidResetLink();
}

export async function consumeResetToken(
  tokenHash: string,
  passwordHash: string,
) {
  const mongoose = await ensureAuthStorage();
  await mongoose.connection.transaction(async (session) => {
    const now = new Date();
    const token = await PasswordReset.findOneAndUpdate(
      { tokenHash, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } },
      { session },
    ).lean();
    if (!token) {
      const existing = await PasswordReset.findOne({ tokenHash })
        .session(session)
        .lean();
      throw tokenError(existing, now) ?? invalidResetLink();
    }
    // A second token or a concurrent reset can only change this version once.
    const user = await User.updateOne(
      accountVersion(token.userId, token.passwordVersion),
      { $set: { passwordHash }, $inc: { passwordVersion: 1 } },
      { session },
    );
    if (user.matchedCount !== 1) throw invalidResetLink();
    await Session.deleteMany({ userId: token.userId }, { session });
  });
}
