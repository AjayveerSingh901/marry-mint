import "server-only";
import type { Db } from "mongodb";
import { ensureAuthStorage } from "@/modules/auth/server/storage";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { ensureWeddingStorage } from "@/modules/weddings/server/storage";
import { Photo } from "./model";

const cache = globalThis as typeof globalThis & {
  marryMintPhotos?: { database: Db; ready: Promise<void> };
};

export async function ensureGalleryStorage() {
  const [mongoose] = await Promise.all([
    ensureWeddingStorage(),
    ensureEventStorage(),
    ensureAuthStorage(),
  ]);
  const database = mongoose.connection.db;
  if (!database) throw new Error("Gallery storage is unavailable.");
  if (cache.marryMintPhotos?.database === database) {
    await cache.marryMintPhotos.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Photo.createCollection();
    await Photo.createIndexes();
  })().catch(() => {
    if (cache.marryMintPhotos?.ready === ready)
      cache.marryMintPhotos = undefined;
    throw new Error("Unable to prepare gallery storage.");
  });
  cache.marryMintPhotos = { database, ready };
  await ready;
  return mongoose;
}
