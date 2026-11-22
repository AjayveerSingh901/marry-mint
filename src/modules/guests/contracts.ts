import { z } from "zod";

export const guestIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, "Choose a valid identifier.")
  .toLowerCase();
export const rsvpStatuses = ["PENDING", "ATTENDING", "NOT_ATTENDING"] as const;
export const rsvpLabels = {
  PENDING: "RSVP pending",
  ATTENDING: "Attending",
  NOT_ATTENDING: "Not attending",
};
export const guestFields = z.strictObject({
  name: z.string().trim().min(1, "Enter a guest or group name.").max(120),
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")]))
    .optional(),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^(?:[+(). -]*\d[\d+(). -]*)?$/, "Enter a valid phone number.")
    .optional(),
  notes: z.string().trim().max(2000).optional(),
  maxGuests: z.number().int().min(1).max(10000).optional(),
  invitedEventIds: z
    .array(guestIdSchema)
    .max(100)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Select each event only once.",
    )
    .optional(),
});
const version = z.number().int().nonnegative();
export const guestCreate = guestFields.extend({
  expectedWeddingId: guestIdSchema,
});
export const guestUpdate = guestFields
  .partial()
  .extend({ expectedVersion: version })
  .refine(
    ({ expectedVersion: _, ...fields }) => Object.keys(fields).length > 0,
    "Provide a guest detail to update.",
  );
export const guestDelete = z.strictObject({
  expectedVersion: version,
  confirmation: z.literal("DELETE"),
});
const boundedNumber = (min: number, max: number) =>
  z
    .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
    .pipe(z.number().int().min(min).max(max));
export const guestQuery = z.strictObject({
  search: z.string().trim().max(120).optional(),
  eventId: z.union([z.literal(""), guestIdSchema]).optional(),
  rsvpStatus: z.union([z.literal(""), z.enum(rsvpStatuses)]).optional(),
  invitationSent: z.enum(["true", "false"]).optional(),
  page: boundedNumber(1, 100000).default(1),
  limit: boundedNumber(1, 100).default(20),
});
export type GuestFields = z.infer<typeof guestFields>;
export type GuestFilters = z.infer<typeof guestQuery>;
export type GuestEvent = {
  id: string;
  name: string;
  startsAt: string;
  archivedAt: string | null;
};
export type GuestDetails = {
  id: string;
  version: number;
  name: string;
  email: string;
  phone: string;
  notes: string;
  maxGuests: number;
  invitedEventIds: string[];
  invitedEvents: GuestEvent[];
  rsvpStatus: (typeof rsvpStatuses)[number];
  attendingCount: number | null;
  invitationSentAt: string | null;
  lastReminderSentAt: string | null;
  rsvpUpdatedAt: string | null;
};
export type GuestSummary = {
  groups: number;
  capacity: number;
  confirmed: number;
};
