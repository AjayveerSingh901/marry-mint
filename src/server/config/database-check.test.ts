import { describe, expect, it } from "vitest";
import { getDatabaseCheckConfig } from "./database-check";

const uri = "mongodb://test-user:private-password@example.invalid";

describe("database check target", () => {
  it.each(["marry_mint_dev", "marry_mint_test"])(
    "accepts dedicated non-production settings for %s",
    (dbName) => {
      expect(
        getDatabaseCheckConfig({
          MONGODB_TEST_URI: uri,
          MONGODB_TEST_DB_NAME: dbName,
        }),
      ).toEqual({ uri, dbName });
    },
  );

  it("rejects application settings without a dedicated check target", () => {
    expect(() =>
      getDatabaseCheckConfig({
        MONGODB_URI: uri,
        MONGODB_DB_NAME: "marry_mint_prod",
      }),
    ).toThrow("dedicated MONGODB_TEST_URI");
  });

  it.each([undefined, "", "production", "marry_mint", "marry_mint_prod"])(
    "rejects a missing or unapproved database name %j",
    (dbName) => {
      expect(() =>
        getDatabaseCheckConfig({
          MONGODB_TEST_URI: uri,
          MONGODB_TEST_DB_NAME: dbName,
        }),
      ).toThrow("outside production");
    },
  );

  it("rejects production execution even with a development database name", () => {
    expect(() =>
      getDatabaseCheckConfig({
        NODE_ENV: "production",
        MONGODB_TEST_URI: uri,
        MONGODB_TEST_DB_NAME: "marry_mint_dev",
      }),
    ).toThrow("outside production");
  });

  it("requires a separate URI even when the app is configured", () => {
    expect(() =>
      getDatabaseCheckConfig({
        MONGODB_URI: uri,
        MONGODB_TEST_DB_NAME: "marry_mint_test",
      }),
    ).toThrow("dedicated MONGODB_TEST_URI");
  });

  it("rejects malformed check credentials without exposing them", () => {
    expect(() =>
      getDatabaseCheckConfig({
        MONGODB_TEST_URI: "https://user:private-password@example.invalid",
        MONGODB_TEST_DB_NAME: "marry_mint_test",
      }),
    ).toThrow(/^Invalid database configuration: MONGODB_URI$/);
  });
});
