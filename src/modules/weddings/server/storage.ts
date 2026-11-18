import "server-only";
import type { Db } from "mongodb";
import { connectDatabase } from "@/server/db/connection";
import { Wedding, WeddingMembership } from "./models";

const weddingGlobal = globalThis as typeof globalThis & {
  marryMintWeddingStorage?: { database: Db; ready: Promise<void> };
};
export async function ensureWeddingStorage() {
  const mongoose = await connectDatabase();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Wedding database is unavailable.");
  if (weddingGlobal.marryMintWeddingStorage?.database === database) {
    await weddingGlobal.marryMintWeddingStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    for (const model of [Wedding, WeddingMembership]) {
      await model.createCollection();
      await model.createIndexes();
    }
  })().catch(() => {
    if (weddingGlobal.marryMintWeddingStorage?.ready === ready)
      weddingGlobal.marryMintWeddingStorage = undefined;
    throw new Error("Unable to prepare wedding storage.");
  });
  weddingGlobal.marryMintWeddingStorage = { database, ready };
  await ready;
  return mongoose;
}
