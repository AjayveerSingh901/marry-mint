import { describe, expect, it } from "vitest";
import { signinSchema } from "./contracts";

describe("sign-in validation", () => {
  it("trims email and preserves the existing password exactly", () => {
    expect(
      signinSchema.parse({
        email: "  priya@example.com  ",
        password: " x ",
      }),
    ).toEqual({ email: "priya@example.com", password: " x " });
  });

  it.each(["", "priya", "priya@", "@example.com"])(
    "rejects invalid email %j",
    (email) => {
      expect(
        signinSchema.safeParse({ email, password: "password" }).success,
      ).toBe(false);
    },
  );

  it("requires a password", () => {
    expect(
      signinSchema.safeParse({
        email: "priya@example.com",
        password: "",
      }).success,
    ).toBe(false);
  });

  it("accepts existing passwords independently of signup length and composition", () => {
    expect(
      signinSchema.safeParse({
        email: "priya@example.com",
        password: "short",
      }).success,
    ).toBe(true);
  });
});
