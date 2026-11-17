import { existsSync } from "node:fs";
import mongoose from "mongoose";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { getDatabaseCheckConfig } from "../config/database-check";
import { connectDatabase } from "./connection";

beforeAll(() => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  // Fail before opening a socket. Application settings are never a fallback.
  const config = getDatabaseCheckConfig();
  vi.stubEnv("MONGODB_URI", config.uri);
  vi.stubEnv("MONGODB_DB_NAME", config.dbName);
});

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    vi.unstubAllEnvs();
  }
}, 15_000);

it("connects to the configured development database and authenticates its user", async () => {
  const connection = await connectDatabase();
  const reusedConnection = await connectDatabase();
  expect(reusedConnection).toBe(connection);
  const database = connection.connection.db;
  if (!database)
    throw new Error("MongoDB did not provide a database connection.");

  // Read-only verification, including explicit proof of database authentication.
  let authenticatedUserCount = 0;
  try {
    await database.command({ ping: 1 });
    const status = await database.command({
      connectionStatus: 1,
      showPrivileges: false,
    });
    authenticatedUserCount = status.authInfo.authenticatedUsers.length;
  } catch {
    throw new Error(
      "Database verification failed. Check Atlas credentials and network access.",
    );
  }
  expect(
    authenticatedUserCount,
    "An authenticated database user is required.",
  ).toBeGreaterThan(0);
}, 30_000);
