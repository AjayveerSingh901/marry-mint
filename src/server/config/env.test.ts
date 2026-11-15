import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("application configuration", () => {
  it("starts without provider credentials", () => {
    expect(parseEnv({}).appUrl).toBe("http://localhost:3000");
  });

  it("normalizes the configured application origin", () => {
    expect(
      parseEnv({ NEXT_PUBLIC_APP_URL: "https://marry-mint.example/" }).appUrl,
    ).toBe("https://marry-mint.example");
  });

  it.each([
    "not-a-url",
    "javascript:alert(1)",
    "ftp://marry-mint.example",
    "https://user:password@marry-mint.example",
    "https://marry-mint.example/invite",
    "https://marry-mint.example?token=secret",
    "https://marry-mint.example#fragment",
    "",
  ])("rejects an unsafe or malformed origin: %s", (value) => {
    expect(() => parseEnv({ NEXT_PUBLIC_APP_URL: value })).toThrow(
      "Invalid application configuration: NEXT_PUBLIC_APP_URL",
    );
  });

  it("does not disclose a rejected configuration value", () => {
    const invalidUrl = "https://user:private-password@marry-mint.example";

    expect(() => parseEnv({ NEXT_PUBLIC_APP_URL: invalidUrl })).toThrow(
      /^Invalid application configuration: NEXT_PUBLIC_APP_URL$/,
    );
  });
});
