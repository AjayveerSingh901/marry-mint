import "server-only";
import type { Types } from "mongoose";
import { Session, User } from "./models";

export async function findCredentials(emailNormalized: string) {
  return User.findOne({ emailNormalized }).select("+passwordHash").lean();
}

export async function createLoginSession(
  userId: Types.ObjectId,
  data: { tokenHash: string; expiresAt: Date; passwordVersion: number },
) {
  await Session.create({ userId, ...data });
}

export async function deleteSessionByHash(tokenHash: string) {
  return Session.findOneAndDelete({ tokenHash }).lean();
}
