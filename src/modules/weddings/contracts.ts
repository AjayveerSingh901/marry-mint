import { z } from "zod";

export const weddingSchema = z.strictObject({
  brideName: z.string().trim().min(1, "Enter the bride’s name.").max(120),
  groomName: z.string().trim().min(1, "Enter the groom’s name.").max(120),
  weddingDate: z.iso.date("Choose a valid wedding date."),
  weddingTime: z
    .union([
      z.literal(""),
      z.iso.time({ precision: -1, error: "Enter a valid wedding time." }),
    ])
    .optional(),
  timeZone: z
    .string()
    .max(100)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid time zone."),
  location: z.strictObject({
    formattedAddress: z
      .string()
      .trim()
      .min(1, "Enter the wedding city or location.")
      .max(500),
  }),
  title: z.string().trim().max(200).optional(),
  description: z.string().trim().max(2000).optional(),
});

export type WeddingInput = z.infer<typeof weddingSchema>;

export const weddingUpdateSchema = weddingSchema
  .partial()
  .extend({
    expectedWeddingId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .toLowerCase(),
  })
  .refine(
    (input) => Object.keys(input).some((key) => key !== "expectedWeddingId"),
    "Provide at least one wedding detail to update.",
  );
export type WeddingUpdateInput = z.infer<typeof weddingUpdateSchema>;
export const weddingDeleteSchema = z.strictObject({
  expectedWeddingId: z.string().regex(/^[a-f0-9]{24}$/i),
  confirmation: z.literal("DELETE"),
});
export type WeddingDetails = WeddingInput & {
  id: string;
  role: string;
  isCreator: boolean;
  website: { slug: string };
};
