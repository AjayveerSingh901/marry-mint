import "server-only";
import type { Db } from "mongodb";
import { ensureAuthStorage } from "@/modules/auth/server/storage";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { ensureWeddingStorage } from "@/modules/weddings/server/storage";
import { Photo } from "./model";

const cache = globalThis as typeof globalThis & {
  marryMintS3Photos?: { database: Db; ready: Promise<void> };
};

export async function ensureGalleryStorage() {
  const [mongoose] = await Promise.all([
    ensureWeddingStorage(),
    ensureEventStorage(),
    ensureAuthStorage(),
  ]);
  const database = mongoose.connection.db;
  if (!database) throw new Error("Gallery storage is unavailable.");
  if (cache.marryMintS3Photos?.database === database) {
    await cache.marryMintS3Photos.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Photo.createCollection();
    await Photo.createIndexes();
  })().catch(() => {
    if (cache.marryMintS3Photos?.ready === ready)
      cache.marryMintS3Photos = undefined;
    throw new Error("Unable to prepare gallery storage.");
  });
  cache.marryMintS3Photos = { database, ready };
  await ready;
  return mongoose;
}
