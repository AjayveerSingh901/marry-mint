import { z } from "zod";

export const eventTypes = [
  "ROKA",
  "ENGAGEMENT",
  "MEHENDI",
  "HALDI",
  "SANGEET",
  "COCKTAIL",
  "WEDDING",
  "RECEPTION",
  "CUSTOM",
] as const;
export const objectIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, "Invalid identifier.")
  .toLowerCase();
const timestamp = z.iso.datetime({
  offset: true,
  error: "Enter a valid date and time with an offset.",
});

export const eventFieldsSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter an event name.").max(200),
  type: z.enum(eventTypes).nullable().optional(),
  startsAt: timestamp,
  endsAt: timestamp.nullable().optional(),
  venueName: z.string().trim().max(200).optional(),
  address: z.string().trim().max(1000).optional(),
  description: z.string().trim().max(5000).optional(),
  dressCode: z.string().trim().max(500).optional(),
});

function validateRange(
  input: { startsAt: string; endsAt?: string | null },
  ctx: z.RefinementCtx,
) {
  if (input.endsAt && Date.parse(input.endsAt) <= Date.parse(input.startsAt)) {
    ctx.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "End time must be after the start time.",
    });
  }
}

export const eventSchema = eventFieldsSchema.superRefine(validateRange);
export const eventCreateSchema = eventFieldsSchema
  .extend({ expectedWeddingId: objectIdSchema })
  .superRefine(validateRange);
export const eventUpdateSchema = eventFieldsSchema
  .partial()
  .extend({ expectedVersion: z.number().int().nonnegative() })
  .refine(
    (input) => Object.keys(input).some((key) => key !== "expectedVersion"),
    "Provide an event detail to update.",
  );
export const eventArchiveSchema = z.strictObject({
  confirmation: z.literal("ARCHIVE"),
  expectedVersion: z.number().int().nonnegative(),
});
export const eventQuerySchema = z
  .strictObject({
    includeArchived: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    from: timestamp.optional(),
    to: timestamp.optional(),
  })
  .refine(
    (value) =>
      !value.from ||
      !value.to ||
      Date.parse(value.to) >= Date.parse(value.from),
    "The end of the date range must follow its start.",
  );

export type EventInput = z.infer<typeof eventFieldsSchema>;
export type EventFilters = z.infer<typeof eventQuerySchema>;
export type EventDetails = EventInput & {
  id: string;
  version: number;
  archivedAt: string | null;
};

export const localEventSchema = eventFieldsSchema
  .omit({ startsAt: true, endsAt: true })
  .extend({
    startDate: z.iso.date("Enter a valid event date."),
    startTime: z.iso.time({ precision: -1, error: "Enter the start time." }),
    endDate: z.union([z.literal(""), z.iso.date("Enter a valid end date.")]),
    endTime: z.union([
      z.literal(""),
      z.iso.time({ precision: -1, error: "Enter a valid end time." }),
    ]),
  })
  .superRefine((input, ctx) => {
    if (input.endDate && !input.endTime)
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Enter an end time or clear the end date.",
      });
    if (
      input.endTime &&
      Date.parse(
        `${input.endDate || input.startDate}T${input.endTime}:00+05:30`,
      ) <= Date.parse(`${input.startDate}T${input.startTime}:00+05:30`)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message:
          "End time must be after the start. Choose the next date for an overnight event.",
      });
    }
  });

export function toEventInput(
  input: z.infer<typeof localEventSchema>,
): EventInput {
  const { startDate, startTime, endDate, endTime, ...fields } = input;
  return {
    ...fields,
    startsAt: new Date(`${startDate}T${startTime}:00+05:30`).toISOString(),
    endsAt: endTime
      ? new Date(`${endDate || startDate}T${endTime}:00+05:30`).toISOString()
      : null,
  };
}
