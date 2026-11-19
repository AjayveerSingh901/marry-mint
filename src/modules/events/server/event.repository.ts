import "server-only";
import type { ClientSession, Types } from "mongoose";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { AppError } from "@/server/http/errors";
import type { EventDetails, EventFilters, EventInput } from "../contracts";
import { Event, type EventRecord } from "./model";
import { ensureEventStorage } from "./storage";

export type EventActor = { userId: string; weddingId: string };

function details(
  record: EventRecord & { _id: Types.ObjectId; __v?: number },
): EventDetails {
  return {
    id: String(record._id),
    version: record.__v ?? 0,
    name: record.name,
    type: record.type as EventInput["type"],
    startsAt: record.startsAt.toISOString(),
    endsAt: record.endsAt?.toISOString() ?? null,
    venueName: record.venueName ?? "",
    address: record.address ?? "",
    description: record.description ?? "",
    dressCode: record.dressCode ?? "",
    archivedAt: record.archivedAt?.toISOString() ?? null,
  };
}

async function lockWedding(actor: EventActor, session: ClientSession) {
  const membership = await WeddingMembership.findOne({
    userId: actor.userId,
    weddingId: actor.weddingId,
    role: { $in: ["ADMIN", "MANAGER"] },
  })
    .session(session)
    .select("_id")
    .lean();
  if (!membership) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  // Share a write with wedding archival, so concurrent deletion cannot leave a new active event behind.
  const wedding = await Wedding.findOneAndUpdate(
    { _id: actor.weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  )
    .select("_id")
    .lean();
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
}

export async function listEventsForWedding(
  weddingId: string,
  filters: EventFilters,
) {
  await ensureEventStorage();
  const records = await Event.find({
    weddingId,
    ...(!filters.includeArchived ? { archivedAt: null } : {}),
    ...(filters.from || filters.to
      ? {
          startsAt: {
            ...(filters.from ? { $gte: new Date(filters.from) } : {}),
            ...(filters.to ? { $lte: new Date(filters.to) } : {}),
          },
        }
      : {}),
  })
    .sort({ startsAt: 1, _id: 1 })
    .lean();
  return records.map(details);
}

export async function upcomingEventsForWedding(weddingId: string, now: Date) {
  await ensureEventStorage();
  const records = await Event.find({
    weddingId,
    archivedAt: null,
    startsAt: { $gte: now },
  })
    .sort({ startsAt: 1, _id: 1 })
    .limit(3)
    .lean();
  return records.map(details);
}

export async function findEventForWedding(weddingId: string, eventId: string) {
  await ensureEventStorage();
  const record = await Event.findOne({ _id: eventId, weddingId }).lean();
  if (!record) throw new AppError("NOT_FOUND", "Event not found.", 404);
  return details(record);
}

export async function insertEvent(actor: EventActor, input: EventInput) {
  const mongoose = await ensureEventStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    const [record] = await Event.create(
      [{ ...input, weddingId: actor.weddingId }],
      { session },
    );
    return details(record);
  });
}

export async function replaceEvent(
  actor: EventActor,
  eventId: string,
  input: EventInput,
  expectedVersion: number,
) {
  const mongoose = await ensureEventStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    const record = await Event.findOneAndUpdate(
      {
        _id: eventId,
        weddingId: actor.weddingId,
        archivedAt: null,
        __v: expectedVersion,
      },
      { $set: input, $inc: { __v: 1 } },
      { session, runValidators: true, returnDocument: "after" },
    ).lean();
    if (!record)
      throw new AppError(
        "CONFLICT",
        "This event changed. Reload it before saving.",
        409,
      );
    return details(record);
  });
}

export async function archiveEventRecord(
  actor: EventActor,
  eventId: string,
  expectedVersion: number,
) {
  const mongoose = await ensureEventStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    const record = await Event.findOne({
      _id: eventId,
      weddingId: actor.weddingId,
    })
      .session(session)
      .lean();
    if (!record) throw new AppError("NOT_FOUND", "Event not found.", 404);
    if (record.archivedAt) return { success: true };
    const archived = await Event.findOneAndUpdate(
      {
        _id: eventId,
        weddingId: actor.weddingId,
        archivedAt: null,
        __v: expectedVersion,
      },
      { $set: { archivedAt: new Date() }, $inc: { __v: 1 } },
      { session, returnDocument: "after" },
    )
      .select("_id")
      .lean();
    if (!archived)
      throw new AppError(
        "CONFLICT",
        "This event changed. Reload it before archiving.",
        409,
      );
    return { success: true };
  });
}
