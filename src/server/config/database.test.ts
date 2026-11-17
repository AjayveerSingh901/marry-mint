import { describe, expect, it } from "vitest";
import { getDatabaseConfig } from "./database";

describe("database configuration", () => {
  it.each([
    "mongodb+srv://user:password@cluster.example.invalid/?retryWrites=true",
    "mongodb://127.0.0.1:27017",
    "mongodb://host-one:27017,host-two:27017/?replicaSet=example",
  ])("accepts a MongoDB URI with an explicit database name", (uri) => {
    expect(
      getDatabaseConfig({
        MONGODB_URI: uri,
        MONGODB_DB_NAME: "marry_mint_dev",
      }),
    ).toEqual({ uri, dbName: "marry_mint_dev" });
  });

  it("requires configuration when database access is requested", () => {
    expect(() => getDatabaseConfig({})).toThrow(
      "Invalid database configuration: MONGODB_URI, MONGODB_DB_NAME",
    );
  });

  it.each([undefined, "", "   "])(
    "requires an explicit database name",
    (dbName) => {
      expect(() =>
        getDatabaseConfig({
          MONGODB_URI: "mongodb://127.0.0.1:27017",
          MONGODB_DB_NAME: dbName,
        }),
      ).toThrow("Invalid database configuration: MONGODB_DB_NAME");
    },
  );

  it.each([
    "",
    "https://user:private-password@example.invalid",
    "mongodb+srv://user:<password>@cluster.example.invalid",
    "mongodb://a host",
  ])("rejects malformed values without exposing credentials", (uri) => {
    expect(() =>
      getDatabaseConfig({
        MONGODB_URI: uri,
        MONGODB_DB_NAME: "marry_mint_dev",
      }),
    ).toThrow(/^Invalid database configuration: MONGODB_URI$/);
  });
});
