import { describe, expect, it } from "vitest";
import { expenseFieldsSchema, expenseQuerySchema } from "./contracts";
import { formatINR, parseRupees, rupeesInputValue } from "./money";

describe("expense amounts and payment dates", () => {
  it.each([
    ["15000.50", 1500050],
    ["1.01", 101],
    ["0.09", 9],
    [" 115000 ", 11500000],
    ["90071992547409.91", Number.MAX_SAFE_INTEGER],
  ])(
    "converts %s to exact integer paise and round-trips it",
    (rupees, paise) => {
      expect(parseRupees(rupees)).toBe(paise);
      expect(parseRupees(rupeesInputValue(paise))).toBe(paise);
    },
  );

  it.each(["", "0", "-10", "1.009", "1e3", "10abc", "90071992547409.92"])(
    "rejects the unsupported amount %s",
    (amount) => expect(parseRupees(amount)).toBeUndefined(),
  );

  it("formats INR grouping and keeps fractional paise visible", () => {
    expect(formatINR(11500000)).toBe("₹1,15,000");
    expect(formatINR(11500009)).toBe("₹1,15,000.09");
  });

  it("allows only positive integer paise, INR, and real calendar dates", () => {
    const valid = {
      title: "Venue deposit",
      amountPaise: 101,
      currency: "INR",
      expenseDate: "2026-11-24",
      category: "VENUE",
    };
    expect(expenseFieldsSchema.safeParse(valid).success).toBe(true);
    for (const change of [
      { amountPaise: 0 },
      { amountPaise: 1.5 },
      { amountPaise: Number.MAX_SAFE_INTEGER + 1 },
      { currency: "USD" },
      { expenseDate: "2026-02-29" },
      { expenseDate: "2026-11-24T00:00:00Z" },
      { status: "UNPAID" },
    ]) {
      expect(
        expenseFieldsSchema.safeParse({ ...valid, ...change }).success,
      ).toBe(false);
    }
  });

  it("normalizes blank filters and rejects an inverted date range", () => {
    expect(
      expenseQuerySchema.parse({ category: "", eventId: "", from: "", to: "" }),
    ).toMatchObject({
      category: undefined,
      eventId: undefined,
      from: undefined,
      to: undefined,
      page: 1,
      limit: 20,
    });
    expect(
      expenseQuerySchema.safeParse({ from: "2026-11-25", to: "2026-11-24" })
        .success,
    ).toBe(false);
  });
});
