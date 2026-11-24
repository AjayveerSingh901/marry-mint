import { expect, it } from "vitest";
import { parseRupees } from "@/modules/expenses/money";
import { vendorFieldsSchema, vendorQuerySchema } from "./contracts";

const basics = { name: "  Pixel Photography ", category: "PHOTOGRAPHER" };

it("allows no price and stores zero or decimal prices in integer paise", () => {
  expect(vendorFieldsSchema.parse(basics)).toEqual({
    name: "Pixel Photography",
    category: "PHOTOGRAPHER",
  });
  expect(
    vendorFieldsSchema.parse({ ...basics, totalAgreedCostPaise: null })
      .totalAgreedCostPaise,
  ).toBeNull();
  expect(parseRupees("0.00", { allowZero: true })).toBe(0);
  expect(parseRupees("15000.25", { allowZero: true })).toBe(1500025);
  expect(parseRupees("0.00")).toBeUndefined();
  expect(
    vendorFieldsSchema.safeParse({ ...basics, totalAgreedCostPaise: 1.2 })
      .success,
  ).toBe(false);
});

it("rejects unsafe websites and duplicate event IDs after normalization", () => {
  expect(
    vendorFieldsSchema.safeParse({ ...basics, website: "javascript:alert(1)" })
      .success,
  ).toBe(false);
  expect(
    vendorFieldsSchema.safeParse({ ...basics, website: "https://example.com" })
      .success,
  ).toBe(true);
  expect(
    vendorFieldsSchema.safeParse({
      ...basics,
      eventIds: ["a".repeat(24), "A".repeat(24)],
    }).success,
  ).toBe(false);
});

it("defaults to active vendors and parses archive and linked-event filters", () => {
  expect(vendorQuerySchema.parse({}).includeArchived).toBe(false);
  expect(
    vendorQuerySchema.parse({
      includeArchived: "true",
      eventId: "A".repeat(24),
    }),
  ).toMatchObject({
    includeArchived: true,
    eventId: "a".repeat(24),
  });
});
