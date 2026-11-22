import "server-only";
import type { Db } from "mongodb";
import { ensureWeddingStorage } from "@/modules/weddings/server/storage";
import { TeamInvitation } from "./model";
const cache = globalThis as typeof globalThis & {
  marryMintTeamStorage?: { database: Db; ready: Promise<void> };
};
export async function ensureTeamStorage() {
  const mongoose = await ensureWeddingStorage();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Team storage is unavailable.");
  if (cache.marryMintTeamStorage?.database !== database) {
    const ready = (async () => {
      await TeamInvitation.createCollection();
      await TeamInvitation.createIndexes();
    })().catch(() => {
      if (cache.marryMintTeamStorage?.ready === ready)
        cache.marryMintTeamStorage = undefined;
      throw new Error("Unable to prepare team storage.");
    });
    cache.marryMintTeamStorage = { database, ready };
  }
  await cache.marryMintTeamStorage.ready;
  return mongoose;
}
