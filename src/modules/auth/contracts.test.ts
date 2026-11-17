import { describe, expect, it } from "vitest";
import { signupSchema } from "./contracts";

const validInput = {
  name: "Priya Sharma",
  email: "priya@example.com",
  password: "a lovely wedding day",
};

describe("signup validation", () => {
  it.each([
    "a".repeat(15),
    "a lovely wedding day",
    "🎉".repeat(15),
    "a".repeat(128),
  ])(
    "accepts passphrases and the supported password boundaries",
    (password) => {
      expect(signupSchema.safeParse({ ...validInput, password }).success).toBe(
        true,
      );
    },
  );
  it.each(["🎉".repeat(14), "a".repeat(129)])(
    "rejects password lengths outside supported code-point boundaries",
    (password) => {
      expect(signupSchema.safeParse({ ...validInput, password }).success).toBe(
        false,
      );
    },
  );
  it("rejects unexpected fields", () => {
    expect(
      signupSchema.safeParse({ ...validInput, role: "ADMIN" }).success,
    ).toBe(false);
  });
  it("trims name and email while preserving the exact password", () => {
    const input = {
      ...validInput,
      name: "  Priya Sharma  ",
      email: "  priya@example.com  ",
      password: " a lovely wedding day ",
    };
    expect(signupSchema.parse(input)).toEqual({
      ...validInput,
      password: input.password,
    });
  });

  it.each(["", "   "])("rejects an empty full name", (name) => {
    const result = signupSchema.safeParse({ ...validInput, name });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.flatten().fieldErrors.name).toBeDefined();
  });

  it.each(["", "priya", "priya@", "priya example.com"])(
    "rejects invalid email addresses",
    (email) => {
      expect(signupSchema.safeParse({ ...validInput, email }).success).toBe(
        false,
      );
    },
  );

  it.each(["", "Short1", "onlyletters", "12345678"])(
    "rejects passwords that miss the minimum password length",
    (password) => {
      expect(signupSchema.safeParse({ ...validInput, password }).success).toBe(
        false,
      );
    },
  );

  it("accepts the minimum displayed password length", () => {
    expect(
      signupSchema.safeParse({ ...validInput, password: "a".repeat(15) })
        .success,
    ).toBe(true);
  });
});
