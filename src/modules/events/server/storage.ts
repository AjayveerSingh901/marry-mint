import "server-only";
import type { Db } from "mongodb";
import { connectDatabase } from "@/server/db/connection";
import { Event } from "./model";

const eventGlobal = globalThis as typeof globalThis & {
  marryMintEventStorage?: { database: Db; ready: Promise<void> };
};
export async function ensureEventStorage() {
  const mongoose = await connectDatabase();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Event storage is unavailable.");
  if (eventGlobal.marryMintEventStorage?.database === database) {
    await eventGlobal.marryMintEventStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Event.createCollection();
    await Event.createIndexes();
  })().catch(() => {
    if (eventGlobal.marryMintEventStorage?.ready === ready)
      eventGlobal.marryMintEventStorage = undefined;
    throw new Error("Unable to prepare event storage.");
  });
  eventGlobal.marryMintEventStorage = { database, ready };
  await ready;
  return mongoose;
}
