import "server-only";
import { randomBytes } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import { Event } from "@/modules/events/server/model";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { AppError } from "@/server/http/errors";
import type {
  GuestDetails,
  GuestFields,
  GuestFilters,
  GuestSummary,
} from "../contracts";
import { Guest, type GuestRecord } from "./model";
import { ensureGuestStorage } from "./storage";

type Record = GuestRecord & { _id: Types.ObjectId; __v: number };
type Actor = { weddingId: string; userId: string };
type Mutation =
  | { kind: "create"; fields: GuestFields }
  | {
      kind: "update";
      id: string;
      version: number;
      fields: Partial<GuestFields>;
    }
  | { kind: "delete"; id: string; version: number };

async function details(
  weddingId: string,
  records: Record[],
  session?: ClientSession,
): Promise<GuestDetails[]> {
  const ids = [
    ...new Set(records.flatMap((record) => record.invitedEventIds.map(String))),
  ];
  const events = ids.length
    ? await Event.find({ weddingId, _id: { $in: ids } })
        .select("name startsAt archivedAt")
        .session(session ?? null)
        .lean()
    : [];
  const byId = new Map(
    events.map((event) => [
      String(event._id),
      {
        id: String(event._id),
        name: event.name,
        startsAt: event.startsAt.toISOString(),
        archivedAt: event.archivedAt?.toISOString() ?? null,
      },
    ]),
  );
  return records.map((record) => ({
    id: String(record._id),
    version: record.__v,
    name: record.name,
    email: record.email,
    phone: record.phone,
    notes: record.notes,
    maxGuests: record.maxGuests,
    invitedEventIds: record.invitedEventIds.map(String),
    invitedEvents: record.invitedEventIds.flatMap((id) => {
      const event = byId.get(String(id));
      return event ? [event] : [];
    }),
    rsvpStatus: record.rsvpStatus as GuestDetails["rsvpStatus"],
    attendingCount: record.attendingCount ?? null,
    invitationSentAt: record.invitationSentAt?.toISOString() ?? null,
    lastReminderSentAt: record.lastReminderSentAt?.toISOString() ?? null,
    rsvpUpdatedAt: record.rsvpUpdatedAt?.toISOString() ?? null,
  }));
}

export function guestListFilter(weddingId: string, filters: GuestFilters) {
  const literal = filters.search?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return {
    weddingId,
    ...(literal
      ? {
          $or: ["name", "emailNormalized", "phone"].map((field) => ({
            [field]: new RegExp(literal, "i"),
          })),
        }
      : {}),
    ...(filters.eventId ? { invitedEventIds: filters.eventId } : {}),
    ...(filters.rsvpStatus ? { rsvpStatus: filters.rsvpStatus } : {}),
    ...(filters.invitationSent
      ? {
          invitationSentAt:
            filters.invitationSent === "true" ? { $ne: null } : null,
        }
      : {}),
  };
}
export async function listGuests(weddingId: string, filters: GuestFilters) {
  await ensureGuestStorage();
  const filter = guestListFilter(weddingId, filters);
  const { page, limit } = filters;
  const collation = { locale: "en", strength: 2 };
  const [records, total] = await Promise.all([
    Guest.find(filter)
      .collation(collation)
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Guest.countDocuments(filter).collation(collation),
  ]);
  return {
    data: await details(weddingId, records),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
export async function guestSummaryForWedding(
  weddingId: string,
): Promise<GuestSummary> {
  await ensureGuestStorage();
  const [summary] = await Guest.aggregate<GuestSummary>([
    { $match: { weddingId: new Types.ObjectId(weddingId) } },
    {
      $group: {
        _id: null,
        groups: { $sum: 1 },
        capacity: { $sum: "$maxGuests" },
        confirmed: {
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
    { $project: { _id: 0, groups: 1, capacity: 1, confirmed: 1 } },
  ]);
  return summary ?? { groups: 0, capacity: 0, confirmed: 0 };
}
function missing() {
  return new AppError("NOT_FOUND", "Guest group not found.", 404);
}
function conflict() {
  return new AppError(
    "CONFLICT",
    "This guest group changed. Reopen it before trying again.",
    409,
  );
}
export async function findGuest(weddingId: string, id: string) {
  await ensureGuestStorage();
  const record = await Guest.findOne({ _id: id, weddingId }).lean();
  if (!record) throw missing();
  return (await details(weddingId, [record]))[0];
}
async function validateNewEvents(
  weddingId: string,
  ids: string[],
  existing: Types.ObjectId[],
  session: ClientSession,
) {
  const previous = new Set(existing.map(String));
  const added = ids.filter((id) => !previous.has(id));
  if (!added.length) return;
  const found = await Event.countDocuments({
    _id: { $in: added },
    weddingId,
    archivedAt: null,
  }).session(session);
  if (found !== added.length)
    throw new AppError(
      "NOT_FOUND",
      "A selected event is unavailable. Reload the form for current choices.",
      404,
    );
}
function editableFields(fields: Partial<GuestFields>) {
  return fields.email === undefined
    ? fields
    : { ...fields, emailNormalized: fields.email.toLowerCase() };
}
export async function writeGuest(
  actor: Actor,
  mutation: Extract<Mutation, { kind: "create" | "update" }>,
): Promise<GuestDetails>;
export async function writeGuest(
  actor: Actor,
  mutation: Extract<Mutation, { kind: "delete" }>,
): Promise<undefined>;
export async function writeGuest(actor: Actor, mutation: Mutation) {
  const mongoose = await ensureGuestStorage();
  const { weddingId, userId } = actor;
  return mongoose.connection.transaction(async (session) => {
    const member = await WeddingMembership.findOne({
      userId,
      weddingId,
      role: { $in: ["ADMIN", "MANAGER"] },
    })
      .session(session)
      .select("_id")
      .lean();
    if (!member) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
    // The parent write also serializes against wedding and event archival.
    const wedding = await Wedding.findOneAndUpdate(
      { _id: weddingId, deletedAt: null },
      { $inc: { __v: 1 } },
      { session },
    )
      .select("_id")
      .lean();
    if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
    if (mutation.kind === "create") {
      await validateNewEvents(
        weddingId,
        mutation.fields.invitedEventIds ?? [],
        [],
        session,
      );
      const [record] = await Guest.create(
        [
          {
            ...editableFields(mutation.fields),
            weddingId,
            invitationToken: randomBytes(32).toString("base64url"),
          },
        ],
        { session },
      );
      return (await details(weddingId, [record], session))[0];
    }
    const identity = { _id: mutation.id, weddingId };
    const current = await Guest.findOne(identity).session(session).lean();
    if (!current) throw missing();
    if (current.__v !== mutation.version) throw conflict();
    const filter = { ...identity, __v: mutation.version };
    if (mutation.kind === "delete") {
      const result = await Guest.deleteOne(filter, { session });
      if (result.deletedCount !== 1) throw conflict();
      return;
    }
    const { maxGuests, invitedEventIds } = mutation.fields;
    if (maxGuests !== undefined && maxGuests < (current.attendingCount ?? 0))
      throw new AppError(
        "VALIDATION_ERROR",
        "Party size cannot be below recorded attendance.",
        400,
        { maxGuests: "Party size cannot be below recorded attendance." },
      );
    await validateNewEvents(
      weddingId,
      invitedEventIds ?? [],
      current.invitedEventIds,
      session,
    );
    const capacity =
      maxGuests === undefined
        ? {}
        : {
            $or: [
              { attendingCount: null },
              { attendingCount: { $lte: maxGuests } },
            ],
          };
    const updated = await Guest.findOneAndUpdate(
      { ...filter, ...capacity },
      { $set: editableFields(mutation.fields), $inc: { __v: 1 } },
      { session, runValidators: true, returnDocument: "after" },
    ).lean();
    if (!updated) throw conflict();
    return (await details(weddingId, [updated], session))[0];
  });
}
