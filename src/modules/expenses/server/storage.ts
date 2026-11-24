import "server-only";
import type { Db } from "mongodb";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { Expense } from "./model";

const expenseGlobal = globalThis as typeof globalThis & {
  marryMintExpenseStorage?: { database: Db; ready: Promise<void> };
};

export async function ensureExpenseStorage() {
  const mongoose = await ensureEventStorage();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Expense storage is unavailable.");
  if (expenseGlobal.marryMintExpenseStorage?.database === database) {
    await expenseGlobal.marryMintExpenseStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Expense.createCollection();
    await Expense.createIndexes();
  })().catch(() => {
    if (expenseGlobal.marryMintExpenseStorage?.ready === ready)
      expenseGlobal.marryMintExpenseStorage = undefined;
    throw new Error("Unable to prepare expense storage.");
  });
  expenseGlobal.marryMintExpenseStorage = { database, ready };
  await ready;
  return mongoose;
}
