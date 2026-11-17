import { hash, argon2id } from "argon2";
import { describe, expect, it } from "vitest";
import { verifyLoginPassword } from "./password";

describe("Argon2 login verification", () => {
  it("verifies existing hashes and preserves password whitespace", async () => {
    const encoded = await hash(" existing passphrase ", { type: argon2id });
    expect(await verifyLoginPassword(encoded, " existing passphrase ")).toBe(
      true,
    );
    expect(await verifyLoginPassword(encoded, "existing passphrase")).toBe(
      false,
    );
  });
  it("rejects an unknown account even if the dummy password matches", async () => {
    expect(
      await verifyLoginPassword(undefined, "dummy account verification only"),
    ).toBe(false);
  });
  it("handles malformed stored hashes through the dummy verification path", async () => {
    expect(await verifyLoginPassword("invalid hash", "sample password")).toBe(
      false,
    );
  });
});
