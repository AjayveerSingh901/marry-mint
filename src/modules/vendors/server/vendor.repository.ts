import "server-only";
import { type ClientSession, Types } from "mongoose";
import { Event } from "@/modules/events/server/model";
import {
  lockPlanningWedding,
  type PlanningActor,
} from "@/modules/weddings/server/planning-write";
import { AppError } from "@/server/http/errors";
import type {
  VendorDetails,
  VendorFilters,
  VendorInput,
  VendorReference,
} from "../contracts";
import { Vendor, type VendorRecord } from "./model";
import { ensureVendorStorage } from "./storage";

type Reference = {
  _id: Types.ObjectId;
  name: string;
  archivedAt?: Date | null;
};

function reference(record: Reference): VendorReference {
  return {
    id: String(record._id),
    name: record.name,
    archivedAt: record.archivedAt?.toISOString() ?? null,
  };
}

function details(
  record: VendorRecord & Reference & { __v?: number },
): VendorDetails {
  return {
    ...reference(record),
    version: record.__v ?? 0,
    category: record.category,
    contactPerson: record.contactPerson,
    phone: record.phone,
    email: record.email,
    address: record.address,
    website: record.website,
    totalAgreedCostPaise: record.totalAgreedCostPaise ?? null,
    eventIds: record.eventIds.map(String),
    notes: record.notes,
    source: "MANUAL",
  };
}

export async function listVendorReferences(
  weddingId: string,
  options: { includeArchived: boolean; ids?: string[] },
) {
  if (options.ids?.length === 0) return [];
  await ensureVendorStorage();
  const records = await Vendor.find({
    weddingId,
    ...(!options.includeArchived && { archivedAt: null }),
    ...(options.ids && { _id: { $in: options.ids } }),
  })
    .sort({ name: 1, _id: 1 })
    .select("name archivedAt")
    .lean();
  return records.map(reference);
}

export async function resolveExpenseVendor(
  weddingId: string,
  vendorId: string | null,
  previousId: string | null,
  session: ClientSession,
) {
  if (!vendorId) return null;
  const vendor = await Vendor.findOne({
    weddingId,
    _id: vendorId,
    ...(vendorId !== previousId && { archivedAt: null }),
  })
    .session(session)
    .select("name archivedAt")
    .lean();
  if (!vendor && vendorId !== previousId)
    throw new AppError(
      "NOT_FOUND",
      "The selected vendor is no longer available.",
      404,
    );
  return vendor ? reference(vendor) : null;
}

export async function listVendors(
  weddingId: string,
  filters: VendorFilters,
  archivedOnly = false,
) {
  await ensureVendorStorage();
  const literal = filters.search?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const search = literal ? new RegExp(literal, "i") : undefined;
  const query = {
    weddingId,
    ...(archivedOnly
      ? { archivedAt: { $ne: null } }
      : !filters.includeArchived
        ? { archivedAt: null }
        : {}),
    ...(filters.category && { category: filters.category }),
    ...(filters.eventId && { eventIds: filters.eventId }),
    ...(search && { $or: [{ name: search }, { contactPerson: search }] }),
  };
  const [records, total] = await Promise.all([
    Vendor.find(query)
      .sort({ name: 1, _id: 1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    Vendor.countDocuments(query),
  ]);
  return {
    vendors: records.map(details),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function vendorDirectoryTotals(weddingId: string) {
  await ensureVendorStorage();
  const [row] = await Vendor.aggregate<{ count: number; agreedPaise: number }>([
    { $match: { weddingId: new Types.ObjectId(weddingId), archivedAt: null } },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        agreedPaise: { $sum: "$totalAgreedCostPaise" },
      },
    },
  ]);
  return row ?? { count: 0, agreedPaise: 0 };
}

function missingVendor() {
  return new AppError("NOT_FOUND", "Vendor not found.", 404);
}

function conflict() {
  return new AppError(
    "CONFLICT",
    "This vendor changed. Reload it before trying again.",
    409,
  );
}

export async function getVendorRecord(weddingId: string, vendorId: string) {
  await ensureVendorStorage();
  const record = await Vendor.findOne({ weddingId, _id: vendorId }).lean();
  if (!record) throw missingVendor();
  return details(record);
}

async function checkNewEvents(
  weddingId: string,
  eventIds: string[],
  previousIds: string[],
  session: ClientSession,
) {
  const previous = new Set(previousIds);
  const added = eventIds.filter((id) => !previous.has(id));
  if (added.length === 0) return;
  const count = await Event.countDocuments({
    weddingId,
    _id: { $in: added },
    archivedAt: null,
  }).session(session);
  if (count !== added.length)
    throw new AppError(
      "NOT_FOUND",
      "A selected event is no longer available.",
      404,
    );
}

export async function createVendorRecord(
  actor: PlanningActor,
  fields: VendorInput,
) {
  const mongoose = await ensureVendorStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(actor, session);
    await checkNewEvents(actor.weddingId, fields.eventIds ?? [], [], session);
    const [record] = await Vendor.create(
      [{ ...fields, weddingId: actor.weddingId }],
      { session },
    );
    return details(record);
  });
}

export async function changeVendorRecord(
  actor: PlanningActor,
  vendorId: string,
  expectedVersion: number,
  changes: Partial<VendorInput> | { archivedAt: Date },
) {
  const mongoose = await ensureVendorStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(actor, session);
    const query = {
      weddingId: actor.weddingId,
      _id: vendorId,
      archivedAt: null,
    };
    const current = await Vendor.findOne(query)
      .session(session)
      .select("eventIds __v")
      .lean();
    if (!current) throw missingVendor();
    if ((current.__v ?? 0) !== expectedVersion) throw conflict();
    if ("eventIds" in changes && changes.eventIds)
      await checkNewEvents(
        actor.weddingId,
        changes.eventIds,
        current.eventIds.map(String),
        session,
      );
    const record = await Vendor.findOneAndUpdate(
      { ...query, __v: expectedVersion },
      { $set: changes, $inc: { __v: 1 } },
      { session, runValidators: true, returnDocument: "after" },
    ).lean();
    if (!record) throw conflict();
    return details(record);
  });
}
