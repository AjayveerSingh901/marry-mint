import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockMongoose } = await vi.hoisted(async () => {
  const { EventEmitter } = await import("node:events");
  return {
    mockMongoose: {
      connection: Object.assign(new EventEmitter(), { readyState: 0 }),
      connect: vi.fn(),
    },
  };
});
vi.mock("mongoose", () => ({ default: mockMongoose }));

const databaseGlobal = globalThis as typeof globalThis & {
  marryMintMongoConnection?: unknown;
};

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("MONGODB_URI", "mongodb://user:private-password@example.invalid");
  vi.stubEnv("MONGODB_DB_NAME", "marry_mint_dev");
  mockMongoose.connection.readyState = 0;
  mockMongoose.connection.removeAllListeners();
  mockMongoose.connect.mockReset();
  delete databaseGlobal.marryMintMongoConnection;
});
afterEach(() => {
  vi.unstubAllEnvs();
  delete databaseGlobal.marryMintMongoConnection;
});

describe("database connection", () => {
  it("shares one connection attempt across simultaneous requests", async () => {
    let finishConnection!: (value: typeof mockMongoose) => void;
    mockMongoose.connect.mockImplementation(() => {
      mockMongoose.connection.readyState = 2;
      return new Promise<typeof mockMongoose>((resolve) => {
        finishConnection = resolve;
      });
    });
    const { connectDatabase } = await import("./connection");
    const first = connectDatabase();
    const second = connectDatabase();
    expect(mockMongoose.connect).toHaveBeenCalledTimes(1);
    mockMongoose.connection.readyState = 1;
    finishConnection(mockMongoose);
    expect(await first).toBe(mockMongoose);
    expect(await second).toBe(mockMongoose);
  });

  it("reuses an established connection after a module reload", async () => {
    mockMongoose.connect.mockImplementation(async () => {
      mockMongoose.connection.readyState = 1;
      return mockMongoose;
    });
    const firstModule = await import("./connection");
    await firstModule.connectDatabase();
    vi.resetModules();
    const reloadedModule = await import("./connection");
    await reloadedModule.connectDatabase();
    expect(mockMongoose.connect).toHaveBeenCalledTimes(1);
    expect(mockMongoose.connect).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        dbName: "marry_mint_dev",
        family: 4,
        autoCreate: false,
        autoIndex: false,
      }),
    );
  });

  it("clears a failed attempt so a later request can retry without disclosing driver details", async () => {
    mockMongoose.connect.mockRejectedValueOnce(
      new Error("mongodb://user:private-password@example.invalid"),
    );
    const { connectDatabase } = await import("./connection");
    await expect(connectDatabase()).rejects.toThrow(
      /^Unable to connect to MongoDB\. Check configuration and Atlas access\.$/,
    );
    expect(mockMongoose.connection.listenerCount("close")).toBe(0);
    mockMongoose.connect.mockImplementation(async () => {
      mockMongoose.connection.readyState = 1;
      return mockMongoose;
    });
    expect(await connectDatabase()).toBe(mockMongoose);
    expect(mockMongoose.connect).toHaveBeenCalledTimes(2);
    expect(mockMongoose.connection.listenerCount("close")).toBe(1);
  });

  it("can reconnect after the connection is explicitly closed", async () => {
    mockMongoose.connect.mockImplementation(async () => {
      mockMongoose.connection.readyState = 1;
      return mockMongoose;
    });
    const { connectDatabase } = await import("./connection");
    await connectDatabase();
    mockMongoose.connection.readyState = 0;
    mockMongoose.connection.emit("close");
    await connectDatabase();
    expect(mockMongoose.connect).toHaveBeenCalledTimes(2);
  });

  it("preserves the reconnecting client during a transient disconnect and module reload", async () => {
    mockMongoose.connect.mockResolvedValue(mockMongoose);
    const { connectDatabase } = await import("./connection");
    await connectDatabase();
    mockMongoose.connection.readyState = 0;
    mockMongoose.connection.emit("disconnected");
    vi.resetModules();
    const reloadedModule = await import("./connection");
    const results = await Promise.all([
      reloadedModule.connectDatabase(),
      reloadedModule.connectDatabase(),
    ]);
    expect(results).toEqual([mockMongoose, mockMongoose]);
    expect(mockMongoose.connect).toHaveBeenCalledTimes(1);
    expect(mockMongoose.connection.listenerCount("close")).toBe(1);
    mockMongoose.connection.readyState = 1;
    expect(await reloadedModule.connectDatabase()).toBe(mockMongoose);
    expect(mockMongoose.connect).toHaveBeenCalledTimes(1);
  });

  it("rejects missing configuration before attempting a network connection", async () => {
    vi.stubEnv("MONGODB_URI", "");
    const { connectDatabase } = await import("./connection");
    await expect(connectDatabase()).rejects.toThrow(
      "Invalid database configuration: MONGODB_URI",
    );
    expect(mockMongoose.connect).not.toHaveBeenCalled();
  });
});
