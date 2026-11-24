import "server-only";
import { Types, type ClientSession } from "mongoose";
import { Event } from "@/modules/events/server/model";
import { Wedding } from "@/modules/weddings/server/models";
import { AppError } from "@/server/http/errors";
import {
  unavailableInvitation,
  type InvitationGuest,
  type InvitationSummary,
  type PublicInvitation,
  type RsvpInput,
} from "../invitation-contracts";
import { Guest } from "./model";
import { ensureGuestStorage } from "./storage";

function unavailable() {
  return new AppError("NOT_FOUND", unavailableInvitation, 404);
}
function activeEvents(
  weddingId: Types.ObjectId | string,
  ids: Types.ObjectId[],
) {
  return { weddingId, _id: { $in: ids }, archivedAt: null };
}
async function findShareableGuest(weddingId: string, id: string) {
  await ensureGuestStorage();
  const guest = await Guest.findOne({ _id: id, weddingId })
    .select("name phone rsvpStatus invitedEventIds +invitationToken")
    .lean();
  if (!guest?.invitationToken) throw unavailable();
  if (!(await Wedding.exists({ _id: weddingId, deletedAt: null })))
    throw unavailable();
  if (!(await Event.exists(activeEvents(weddingId, guest.invitedEventIds))))
    throw new AppError(
      "NO_ACTIVE_EVENTS",
      "Choose at least one active event before sharing this invitation.",
      409,
    );
  return { ...guest, invitationToken: guest.invitationToken };
}
export async function getShareToken(weddingId: string, id: string) {
  return (await findShareableGuest(weddingId, id)).invitationToken;
}
export async function getPendingReminderGuest(weddingId: string, id: string) {
  const guest = await findShareableGuest(weddingId, id);
  if (guest.rsvpStatus !== "PENDING")
    throw new AppError(
      "RSVP_ALREADY_RECEIVED",
      "This group has already replied. Refresh the list to see their RSVP.",
      409,
    );
  return guest;
}
async function resolveGuest(token: string, session?: ClientSession) {
  const guest = await Guest.findOne({ invitationToken: token })
    .select(
      "weddingId invitedEventIds name maxGuests rsvpStatus attendingCount rsvpUpdatedAt __v",
    )
    .session(session ?? null)
    .lean();
  if (!guest) throw unavailable();
  return guest;
}
function publicGuest(
  guest: Awaited<ReturnType<typeof resolveGuest>>,
): InvitationGuest {
  return {
    name: guest.name,
    maxGuests: guest.maxGuests,
    rsvpStatus: guest.rsvpStatus,
    attendingCount: guest.attendingCount ?? null,
  };
}
export async function readInvitation(token: string): Promise<PublicInvitation> {
  await ensureGuestStorage();
  const guest = await resolveGuest(token);
  const wedding = await Wedding.findOne({
    _id: guest.weddingId,
    deletedAt: null,
  })
    .select("brideName groomName weddingDate title location.formattedAddress")
    .lean();
  if (!wedding) throw unavailable();
  const events = await Event.find(
    activeEvents(guest.weddingId, guest.invitedEventIds),
  )
    .select("name startsAt endsAt venueName address dressCode description")
    .sort({ startsAt: 1, _id: 1 })
    .lean();
  if (!events.length) throw unavailable();
  return {
    guest: publicGuest(guest),
    wedding: {
      brideName: wedding.brideName,
      groomName: wedding.groomName,
      weddingDate: wedding.weddingDate,
      title: wedding.title,
      timeZone: "Asia/Kolkata",
      location: wedding.location?.formattedAddress ?? "",
    },
    events: events.map((event) => ({
      name: event.name,
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt?.toISOString() ?? null,
      venueName: event.venueName ?? "",
      address: event.address ?? "",
      dressCode: event.dressCode ?? "",
      description: event.description ?? "",
    })),
  };
}
function validateCapacity(maxGuests: number, input: RsvpInput) {
  if (input.attendingCount > maxGuests)
    throw new AppError(
      "PARTY_SIZE_CHANGED",
      `This invitation allows up to ${maxGuests} people.`,
      400,
    );
}
export async function checkRsvp(token: string, input: RsvpInput) {
  await ensureGuestStorage();
  const guest = await resolveGuest(token);
  if (!(await Wedding.exists({ _id: guest.weddingId, deletedAt: null })))
    throw unavailable();
  if (
    !(await Event.exists(activeEvents(guest.weddingId, guest.invitedEventIds)))
  )
    throw unavailable();
  validateCapacity(guest.maxGuests, input);
  return { id: String(guest._id), version: guest.__v };
}
export async function saveRsvp(
  token: string,
  input: RsvpInput,
  expected: Awaited<ReturnType<typeof checkRsvp>>,
) {
  const mongoose = await ensureGuestStorage();
  return mongoose.connection.transaction(async (session) => {
    const guest = await resolveGuest(token, session);
    if (String(guest._id) !== expected.id) throw unavailable();
    // Serialize with event archival, guest edits and wedding archival.
    const wedding = await Wedding.findOneAndUpdate(
      { _id: guest.weddingId, deletedAt: null },
      { $inc: { __v: 1 } },
      { session },
    )
      .select("_id")
      .lean();
    if (
      !wedding ||
      !(await Event.exists(
        activeEvents(guest.weddingId, guest.invitedEventIds),
      ).session(session))
    )
      throw unavailable();
    validateCapacity(guest.maxGuests, input);
    if (
      guest.rsvpStatus === input.status &&
      guest.attendingCount === input.attendingCount
    )
      return {
        ...input,
        updatedAt: guest.rsvpUpdatedAt?.toISOString() ?? null,
      };
    const updatedAt = new Date();
    const result = await Guest.updateOne(
      {
        _id: guest._id,
        weddingId: guest.weddingId,
        invitationToken: token,
        __v: expected.version,
        maxGuests: { $gte: input.attendingCount },
      },
      {
        $set: {
          rsvpStatus: input.status,
          attendingCount: input.attendingCount,
          rsvpUpdatedAt: updatedAt,
        },
        $inc: { __v: 1 },
      },
      { session, runValidators: true },
    );
    if (!result.matchedCount)
      throw new AppError(
        "CONFLICT",
        "This invitation changed. Review it before saving again.",
        409,
      );
    return { ...input, updatedAt: updatedAt.toISOString() };
  });
}
export async function readRsvpSummary(
  weddingId: string,
): Promise<InvitationSummary> {
  await ensureGuestStorage();
  const countStatus = (status: string) => ({
    $sum: { $cond: [{ $eq: ["$rsvpStatus", status] }, 1, 0] },
  });
  const [result] = await Guest.aggregate<InvitationSummary>([
    { $match: { weddingId: new Types.ObjectId(weddingId) } },
    {
      $group: {
        _id: null,
        totalGuests: { $sum: 1 },
        plannedCapacity: { $sum: "$maxGuests" },
        pendingInvitations: countStatus("PENDING"),
        attendingInvitations: countStatus("ATTENDING"),
        notAttendingInvitations: countStatus("NOT_ATTENDING"),
        totalPeopleAttending: {
          $sum: {
            $cond: [
              { $eq: ["$rsvpStatus", "ATTENDING"] },
              "$attendingCount",
              0,
            ],
          },
        },
      },
    },
    { $project: { _id: 0 } },
  ]);
  return (
    result ?? {
      totalGuests: 0,
      pendingInvitations: 0,
      attendingInvitations: 0,
      notAttendingInvitations: 0,
      totalPeopleAttending: 0,
      plannedCapacity: 0,
    }
  );
}
