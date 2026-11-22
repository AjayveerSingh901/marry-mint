import "server-only";
import type { Db } from "mongodb";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { Guest } from "./model";

const cache = globalThis as typeof globalThis & {
  marryMintGuestStorage?: { database: Db; ready: Promise<void> };
};
export async function ensureGuestStorage() {
  const mongoose = await ensureEventStorage();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Guest storage is unavailable.");
  if (cache.marryMintGuestStorage?.database === database) {
    await cache.marryMintGuestStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Guest.createCollection();
    await Guest.createIndexes();
  })().catch(() => {
    if (cache.marryMintGuestStorage?.ready === ready)
      cache.marryMintGuestStorage = undefined;
    throw new Error("Unable to prepare guest storage.");
  });
  cache.marryMintGuestStorage = { database, ready };
  await ready;
  return mongoose;
}
