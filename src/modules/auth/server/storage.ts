import "server-only";
import type { Db } from "mongodb";
import { connectDatabase } from "@/server/db/connection";
import { AuthRateLimit, PasswordReset, Session, User } from "./models";

const authGlobal = globalThis as typeof globalThis & {
  marryMintAuthStorage?: { database: Db; ready: Promise<void> };
};

export async function ensureAuthStorage() {
  const mongoose = await connectDatabase();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Authentication database is unavailable.");
  if (authGlobal.marryMintAuthStorage?.database === database) {
    await authGlobal.marryMintAuthStorage.ready;
    return mongoose;
  }
  // Build only the indexes required by this feature, before any transaction.
  const ready = (async () => {
    for (const model of [User, Session, AuthRateLimit, PasswordReset]) {
      await model.createCollection();
      await model.createIndexes();
    }
  })().catch(() => {
    if (authGlobal.marryMintAuthStorage?.ready === ready)
      authGlobal.marryMintAuthStorage = undefined;
    throw new Error("Unable to prepare authentication storage.");
  });
  authGlobal.marryMintAuthStorage = { database, ready };
  await ready;
  return mongoose;
}
