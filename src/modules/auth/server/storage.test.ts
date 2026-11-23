import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const models = Array.from({ length: 4 }, () => ({
    createCollection: vi.fn(),
    createIndexes: vi.fn(),
  }));
  const database = {};
  return { models, database, connectDatabase: vi.fn() };
});
vi.mock("@/server/db/connection", () => ({
  connectDatabase: mocks.connectDatabase,
}));
vi.mock("./models", () => ({
  User: mocks.models[0],
  Session: mocks.models[1],
  AuthRateLimit: mocks.models[2],
  PasswordReset: mocks.models[3],
}));
const authGlobal = globalThis as typeof globalThis & {
  marryMintAuthStorage?: unknown;
};
beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  delete authGlobal.marryMintAuthStorage;
  mocks.connectDatabase.mockResolvedValue({
    connection: { db: mocks.database },
  });
});
afterEach(() => {
  delete authGlobal.marryMintAuthStorage;
});

describe("authentication storage initialization", () => {
  it("shares required index setup across concurrent requests and module reloads", async () => {
    const { ensureAuthStorage } = await import("./storage");
    await Promise.all([ensureAuthStorage(), ensureAuthStorage()]);
    vi.resetModules();
    await (await import("./storage")).ensureAuthStorage();
    for (const model of mocks.models) {
      expect(model.createCollection).toHaveBeenCalledTimes(1);
      expect(model.createIndexes).toHaveBeenCalledTimes(1);
    }
  });

  it("clears failed setup so a later request can retry and redacts driver details", async () => {
    mocks.models[0].createIndexes.mockRejectedValueOnce(
      new Error("private database detail"),
    );
    const { ensureAuthStorage } = await import("./storage");
    const results = await Promise.allSettled([
      ensureAuthStorage(),
      ensureAuthStorage(),
    ]);
    for (const result of results) {
      expect(result.status === "rejected" && result.reason.message).toBe(
        "Unable to prepare authentication storage.",
      );
    }
    await expect(ensureAuthStorage()).resolves.toBeDefined();
  });
});
