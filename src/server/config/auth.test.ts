import { describe, expect, it } from "vitest";
import { getAuthConfig } from "./auth";

describe("authentication configuration", () => {
  it.each([undefined, "", "short-private-secret", "z".repeat(64)])(
    "rejects missing or invalid secrets without echoing them",
    (secret) => {
      expect(() => getAuthConfig({ SESSION_SECRET: secret })).toThrow(
        /^Invalid authentication configuration: SESSION_SECRET$/,
      );
    },
  );
  it("accepts a 32-byte hex secret", () => {
    expect(getAuthConfig({ SESSION_SECRET: "ab".repeat(32) })).toEqual({
      sessionSecret: "ab".repeat(32),
    });
  });
});
