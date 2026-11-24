import "server-only";
import type { Db } from "mongodb";
import { ensureEventStorage } from "@/modules/events/server/storage";
import { Vendor } from "./model";

const vendorGlobal = globalThis as typeof globalThis & {
  marryMintVendorStorage?: { database: Db; ready: Promise<void> };
};

export async function ensureVendorStorage() {
  const mongoose = await ensureEventStorage();
  const database = mongoose.connection.db;
  if (!database) throw new Error("Vendor storage is unavailable.");
  if (vendorGlobal.marryMintVendorStorage?.database === database) {
    await vendorGlobal.marryMintVendorStorage.ready;
    return mongoose;
  }
  const ready = (async () => {
    await Vendor.createCollection();
    await Vendor.createIndexes();
  })().catch(() => {
    if (vendorGlobal.marryMintVendorStorage?.ready === ready)
      vendorGlobal.marryMintVendorStorage = undefined;
    throw new Error("Unable to prepare vendor storage.");
  });
  vendorGlobal.marryMintVendorStorage = { database, ready };
  await ready;
  return mongoose;
}
