import { z } from "zod";

export const vendorCategories = [
  "PHOTOGRAPHER",
  "VIDEOGRAPHER",
  "VENUE",
  "CATERER",
  "DECORATOR",
  "DJ",
  "MAKEUP_ARTIST",
  "MEHENDI_ARTIST",
  "PANDIT",
  "CHOREOGRAPHER",
  "FLORIST",
  "WEDDING_PLANNER",
  "TRANSPORT",
  "OTHER",
] as const;
export const vendorCategoryLabels = {
  PHOTOGRAPHER: "Photography",
  VIDEOGRAPHER: "Videography",
  VENUE: "Venue",
  CATERER: "Catering",
  DECORATOR: "Decor",
  DJ: "DJ",
  MAKEUP_ARTIST: "Makeup artist",
  MEHENDI_ARTIST: "Mehendi artist",
  PANDIT: "Pandit",
  CHOREOGRAPHER: "Choreographer",
  FLORIST: "Florist",
  WEDDING_PLANNER: "Wedding planner",
  TRANSPORT: "Transport",
  OTHER: "Other",
} satisfies Record<(typeof vendorCategories)[number], string>;

export const vendorIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i)
  .toLowerCase();
const category = z.enum(vendorCategories, "Choose a category.");
const version = z.number().int().nonnegative();
const blank = z.literal("");
const blankFilter = blank.transform(() => undefined);

export const vendorFieldsSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter a vendor name.").max(200),
  category,
  contactPerson: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(50).optional(),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(blank.or(z.email("Enter a valid email.")))
    .optional(),
  address: z.string().trim().max(500).optional(),
  website: z
    .string()
    .trim()
    .max(500)
    .pipe(
      blank.or(
        z.url({
          protocol: /^https?$/,
          error: "Enter a website starting with https:// or http://.",
        }),
      ),
    )
    .optional(),
  totalAgreedCostPaise: z
    .number()
    .int("Enter a valid price.")
    .nonnegative("Enter a price of zero or more.")
    .nullable()
    .optional(),
  eventIds: z
    .array(vendorIdSchema)
    .max(100)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Select each event once.",
    )
    .optional(),
  notes: z.string().trim().max(2000).optional(),
});
export const vendorCreateSchema = vendorFieldsSchema.extend({
  expectedWeddingId: vendorIdSchema,
});
export const vendorUpdateSchema = vendorFieldsSchema
  .partial()
  .extend({ expectedVersion: version })
  .refine(
    (value) => Object.keys(value).some((key) => key !== "expectedVersion"),
    "Provide a vendor detail to update.",
  );
export const vendorArchiveSchema = z.strictObject({
  expectedVersion: version,
  confirmation: z.literal("ARCHIVE"),
});
export const vendorQuerySchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  category: blankFilter.or(category).optional(),
  eventId: blankFilter.or(vendorIdSchema).optional(),
  includeArchived: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .default(false),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type VendorInput = z.infer<typeof vendorFieldsSchema>;
export type VendorFilters = z.infer<typeof vendorQuerySchema>;
export type VendorReference = {
  id: string;
  name: string;
  archivedAt: string | null;
};
export type VendorDetails = VendorReference & {
  version: number;
  category: VendorInput["category"];
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  totalAgreedCostPaise: number | null;
  eventIds: string[];
  notes: string;
  source: "MANUAL";
};
