import { z } from "zod";
import type { VendorReference } from "@/modules/vendors/contracts";

export const expenseCategories = [
  "VENUE",
  "CATERING",
  "PHOTOGRAPHY",
  "VIDEOGRAPHY",
  "DECORATION",
  "CLOTHING",
  "JEWELLERY",
  "ENTERTAINMENT",
  "INVITATIONS",
  "GIFTS",
  "TRAVEL",
  "MAKEUP",
  "OTHER",
] as const;

export const expenseCategoryLabels: Record<
  (typeof expenseCategories)[number],
  string
> = {
  VENUE: "Venue",
  CATERING: "Catering",
  PHOTOGRAPHY: "Photography",
  VIDEOGRAPHY: "Videography",
  DECORATION: "Decoration",
  CLOTHING: "Clothing",
  JEWELLERY: "Jewellery",
  ENTERTAINMENT: "Entertainment",
  INVITATIONS: "Invitations",
  GIFTS: "Gifts",
  TRAVEL: "Travel",
  MAKEUP: "Makeup",
  OTHER: "Miscellaneous",
};

export const expenseIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i)
  .toLowerCase();
export const expenseCategorySchema = z.enum(
  expenseCategories,
  "Choose a category.",
);
const paymentDate = z.iso.date("Choose a valid payment date.");

export const expenseFieldsSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter an expense title.").max(200),
  amountPaise: z
    .number()
    .int("Enter a valid amount in rupees.")
    .positive("Enter an amount greater than zero."),
  currency: z.literal("INR").optional(),
  expenseDate: paymentDate,
  category: expenseCategorySchema,
  eventId: expenseIdSchema.nullable().optional(),
  vendorId: expenseIdSchema.nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const expenseCreateSchema = expenseFieldsSchema.extend({
  expectedWeddingId: expenseIdSchema,
});
export const expenseUpdateSchema = expenseFieldsSchema
  .partial()
  .extend({
    expectedVersion: z.number().int().nonnegative(),
  })
  .refine(
    (value) => Object.keys(value).some((key) => key !== "expectedVersion"),
    "Provide an expense detail to update.",
  );
export const expenseDeleteSchema = z.strictObject({
  confirmation: z.literal("DELETE"),
  expectedVersion: z.number().int().nonnegative(),
});

export const expenseQuerySchema = z
  .strictObject({
    category: z
      .literal("")
      .transform(() => undefined)
      .or(expenseCategorySchema)
      .optional(),
    eventId: z
      .literal("")
      .transform(() => undefined)
      .or(expenseIdSchema)
      .optional(),
    vendorId: z
      .literal("")
      .transform(() => undefined)
      .or(expenseIdSchema)
      .optional(),
    from: z
      .literal("")
      .transform(() => undefined)
      .or(paymentDate)
      .optional(),
    to: z
      .literal("")
      .transform(() => undefined)
      .or(paymentDate)
      .optional(),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ["to"],
    message: "The end date must be on or after the start date.",
  });

export type ExpenseInput = z.infer<typeof expenseFieldsSchema>;
export type ExpenseCategory = z.infer<typeof expenseCategorySchema>;
export type ExpenseFilters = z.infer<typeof expenseQuerySchema>;
export type ExpenseEvent = {
  id: string;
  name: string;
  archivedAt: string | null;
};
export type ExpenseDetails = {
  id: string;
  version: number;
  title: string;
  amountPaise: number;
  currency: "INR";
  expenseDate: string;
  category: ExpenseCategory;
  notes: string;
  eventId: string | null;
  event: ExpenseEvent | null;
  vendorId: string | null;
  vendor: VendorReference | null;
};
export type ExpenseSummary = {
  totalExpensePaise: number;
  currency: "INR";
  byCategory: { category: ExpenseCategory; amountPaise: number }[];
};
export type ExpensePagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
