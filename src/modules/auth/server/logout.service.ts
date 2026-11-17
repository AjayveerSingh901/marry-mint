import "server-only";
import { deleteSessionByHash } from "./authentication.repository";
import { hashAuthValue } from "./session";
import { ensureAuthStorage } from "./storage";

export async function logoutSession(token: string | undefined) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const tokenHash = hashAuthValue("session", token);
  await ensureAuthStorage();
  const session = await deleteSessionByHash(tokenHash);
  return Boolean(session && session.expiresAt.getTime() > Date.now());
}
