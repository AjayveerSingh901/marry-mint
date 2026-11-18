import "server-only";
import mongoose from "mongoose";
import { getDatabaseConfig } from "../config/database";

// Retain the in-flight connection across concurrent requests and development reloads.
const databaseGlobal = globalThis as typeof globalThis & {
  marryMintMongoConnection?: Promise<typeof mongoose>;
};

export async function connectDatabase() {
  const { uri, dbName } = getDatabaseConfig();
  if (databaseGlobal.marryMintMongoConnection) {
    return databaseGlobal.marryMintMongoConnection;
  }

  const attempt: Promise<typeof mongoose> = mongoose
    .connect(uri, {
      dbName,
      // The development network intermittently fails Atlas TLS with automatic address selection.
      family: 4,
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 10_000,
      bufferCommands: false,
      autoCreate: false,
      autoIndex: false,
    })
    .catch(() => {
      mongoose.connection.removeListener("close", onClose);
      if (databaseGlobal.marryMintMongoConnection === attempt) {
        databaseGlobal.marryMintMongoConnection = undefined;
      }
      // Driver errors can contain connection details. Expose a safe, consistent error.
      throw new Error(
        "Unable to connect to MongoDB. Check configuration and Atlas access.",
      );
    });
  databaseGlobal.marryMintMongoConnection = attempt;
  // A transient disconnect leaves the driver's client alive and reconnecting.
  // Only an explicit close releases an established connection from this cache.
  function onClose() {
    if (databaseGlobal.marryMintMongoConnection === attempt) {
      databaseGlobal.marryMintMongoConnection = undefined;
    }
  }
  mongoose.connection.once("close", onClose);
  return attempt;
}
