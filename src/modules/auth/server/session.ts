import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { getAuthConfig } from "@/server/config/auth";
import { Session, User } from "./models";
import { ensureAuthStorage } from "./storage";

export const SESSION_COOKIE = "mmm_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export function hashAuthValue(purpose: string, value: string) {
  return createHmac("sha256", getAuthConfig().sessionSecret)
    .update(`${purpose}:${value}`)
    .digest("hex");
}

export function newSession(now = new Date()) {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashAuthValue("session", token),
    expiresAt: new Date(now.getTime() + SESSION_MAX_AGE * 1000),
  };
}

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE,
    expires: expiresAt,
  };
}

export async function getSessionUser(
  token: string | undefined,
  now = new Date(),
) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const tokenHash = hashAuthValue("session", token);
  await ensureAuthStorage();
  // TTL cleanup can lag. Expiry is part of authorization on every read.
  const session = await Session.findOne({
    tokenHash,
    expiresAt: { $gt: now },
  }).lean();
  if (!session) return null;
  const user = await User.findById(session.userId)
    .select("_id name email passwordVersion")
    .lean();
  // A login already verifying the old password can finish after the reset.
  return user && (user.passwordVersion ?? 0) === (session.passwordVersion ?? 0)
    ? { id: String(user._id), name: user.name, email: user.email }
    : null;
}
