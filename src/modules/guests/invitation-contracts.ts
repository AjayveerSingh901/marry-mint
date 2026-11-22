import { z } from "zod";
import type { GuestDetails } from "./contracts";

export const invitationToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const rsvpInput = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("ATTENDING"),
    attendingCount: z.number().int().min(1).max(10000),
  }),
  z.strictObject({
    status: z.literal("NOT_ATTENDING"),
    attendingCount: z.literal(0),
  }),
]);
export type RsvpInput = z.infer<typeof rsvpInput>;
export type InvitationGuest = Pick<
  GuestDetails,
  "name" | "maxGuests" | "rsvpStatus" | "attendingCount"
>;
export type InvitationEvent = {
  name: string;
  startsAt: string;
  endsAt: string | null;
  venueName: string;
  address: string;
  dressCode: string;
  description: string;
};
export type PublicInvitation = {
  guest: InvitationGuest;
  wedding: {
    brideName: string;
    groomName: string;
    weddingDate: string;
    title?: string | null;
    timeZone: string;
    location: string;
  };
  events: InvitationEvent[];
};
export type InvitationSummary = {
  totalGuests: number;
  pendingInvitations: number;
  attendingInvitations: number;
  notAttendingInvitations: number;
  totalPeopleAttending: number;
  plannedCapacity: number;
};
export const unavailableInvitation =
  "This invitation is unavailable. Contact your hosts for help.";
