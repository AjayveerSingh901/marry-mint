import "server-only";
import type { Db } from "mongodb";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { Task } from "./model";

const taskGlobal = globalThis as typeof globalThis & {
  marryMintTaskStorage?: { database: Db; ready: Promise<void> };
};
export async function ensureTaskStorage() {
  const mongoose = await ensureEventStorage();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Task storage is unavailable.");
  if (taskGlobal.marryMintTaskStorage?.database === database) {
    await taskGlobal.marryMintTaskStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Task.createCollection();
    await Task.createIndexes();
  })().catch(() => {
    if (taskGlobal.marryMintTaskStorage?.ready === ready)
      taskGlobal.marryMintTaskStorage = undefined;
    throw new Error("Unable to prepare task storage.");
  });
  taskGlobal.marryMintTaskStorage = { database, ready };
  await ready;
  return mongoose;
}
