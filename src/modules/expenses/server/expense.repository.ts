import "server-only";
import { type ClientSession, Types } from "mongoose";
import { Event } from "@/modules/events/server/model";
import type { VendorReference } from "@/modules/vendors/contracts";
import {
  listVendorReferences,
  resolveExpenseVendor,
} from "@/modules/vendors/server/vendor.repository";
import {
  lockPlanningWedding,
  type PlanningActor,
} from "@/modules/weddings/server/planning-write";
import { AppError } from "@/server/http/errors";
import type {
  ExpenseDetails,
  ExpenseEvent,
  ExpenseFilters,
  ExpenseInput,
  ExpenseSummary,
} from "../contracts";
import { Expense, type ExpenseRecord } from "./model";
import { ensureExpenseStorage } from "./storage";

type Record = ExpenseRecord & { _id: Types.ObjectId; __v?: number };

function dateAtMidnight(date: string) {
  return new Date(`${date}T00:00:00.000Z`);
}

function details(
  record: Record,
  event: ExpenseEvent | null = null,
  vendor: VendorReference | null = null,
): ExpenseDetails {
  return {
    id: String(record._id),
    version: record.__v ?? 0,
    title: record.title,
    amountPaise: record.amountPaise,
    currency: "INR",
    expenseDate: record.expenseDate.toISOString().slice(0, 10),
    category: record.category,
    notes: record.notes,
    eventId: record.eventId ? String(record.eventId) : null,
    event,
    vendorId: record.vendorId ? String(record.vendorId) : null,
    vendor,
  };
}

function eventDetails(event: {
  _id: Types.ObjectId;
  name: string;
  archivedAt?: Date | null;
}): ExpenseEvent {
  return {
    id: String(event._id),
    name: event.name,
    archivedAt: event.archivedAt?.toISOString() ?? null,
  };
}

async function withReferences(weddingId: string, records: Record[]) {
  const ids = [
    ...new Set(
      records.flatMap(({ eventId }) => (eventId ? [String(eventId)] : [])),
    ),
  ];
  const vendorIds = [
    ...new Set(
      records.flatMap(({ vendorId }) => (vendorId ? [String(vendorId)] : [])),
    ),
  ];
  const [events, vendors] = await Promise.all([
    ids.length
      ? Event.find({ weddingId, _id: { $in: ids } })
          .select("name archivedAt")
          .lean()
      : [],
    listVendorReferences(weddingId, { ids: vendorIds, includeArchived: true }),
  ]);
  const byId = new Map(
    events.map((event) => [String(event._id), eventDetails(event)]),
  );
  const vendorById = new Map(vendors.map((vendor) => [vendor.id, vendor]));
  return records.map((record) =>
    details(
      record,
      byId.get(String(record.eventId)) ?? null,
      vendorById.get(String(record.vendorId)) ?? null,
    ),
  );
}

export async function listExpensesForWedding(
  weddingId: string,
  filters: ExpenseFilters,
) {
  await ensureExpenseStorage();
  const query = {
    weddingId,
    ...(filters.category && { category: filters.category }),
    ...(filters.eventId && { eventId: filters.eventId }),
    ...(filters.vendorId && { vendorId: filters.vendorId }),
    ...((filters.from || filters.to) && {
      expenseDate: {
        ...(filters.from && { $gte: dateAtMidnight(filters.from) }),
        ...(filters.to && { $lte: dateAtMidnight(filters.to) }),
      },
    }),
  };
  const [records, total] = await Promise.all([
    Expense.find(query)
      .sort({ expenseDate: -1, _id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    Expense.countDocuments(query),
  ]);
  return {
    expenses: await withReferences(weddingId, records),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function expensePaymentsByVendor(
  weddingId: string,
  vendorId?: string,
) {
  await ensureExpenseStorage();
  return Expense.aggregate<{ _id: Types.ObjectId; paidPaise: number }>([
    {
      $match: {
        weddingId: new Types.ObjectId(weddingId),
        vendorId: vendorId
          ? new Types.ObjectId(vendorId)
          : { $type: "objectId" },
      },
    },
    { $group: { _id: "$vendorId", paidPaise: { $sum: "$amountPaise" } } },
  ]);
}

export async function expenseSummaryForWedding(
  weddingId: string,
): Promise<ExpenseSummary> {
  await ensureExpenseStorage();
  const rows = await Expense.aggregate<{
    _id: ExpenseDetails["category"];
    amountPaise: number;
  }>([
    { $match: { weddingId: new Types.ObjectId(weddingId) } },
    { $group: { _id: "$category", amountPaise: { $sum: "$amountPaise" } } },
    { $sort: { amountPaise: -1, _id: 1 } },
  ]);
  const totalExpensePaise = rows.reduce(
    (total, row) => total + row.amountPaise,
    0,
  );
  if (!Number.isSafeInteger(totalExpensePaise))
    throw new Error("Expense total exceeds the supported precision.");
  return {
    totalExpensePaise,
    currency: "INR",
    byCategory: rows.map(({ _id, amountPaise }) => ({
      category: _id,
      amountPaise,
    })),
  };
}

export async function findExpenseForWedding(
  weddingId: string,
  expenseId: string,
) {
  await ensureExpenseStorage();
  const record = await Expense.findOne({ _id: expenseId, weddingId }).lean();
  if (!record) throw missingExpense();
  return (await withReferences(weddingId, [record]))[0];
}

async function linkedEvent(
  weddingId: string,
  eventId: string | null,
  previousId: string | null,
  session: ClientSession,
) {
  if (!eventId) return null;
  const event = await Event.findOne({
    weddingId,
    _id: eventId,
    ...(eventId !== previousId && { archivedAt: null }),
  })
    .session(session)
    .select("name archivedAt")
    .lean();
  if (!event && eventId !== previousId)
    throw new AppError(
      "NOT_FOUND",
      "The selected event is no longer available.",
      404,
    );
  return event ? eventDetails(event) : null;
}

function missingExpense() {
  return new AppError("NOT_FOUND", "Expense not found.", 404);
}

function conflict() {
  return new AppError(
    "CONFLICT",
    "This expense changed. Reload it before trying again.",
    409,
  );
}

async function checkTotal(
  weddingId: string,
  increase: number,
  session: ClientSession,
) {
  if (increase <= 0) return;
  const [row] = await Expense.aggregate<{ total: number }>([
    { $match: { weddingId: new Types.ObjectId(weddingId) } },
    { $group: { _id: null, total: { $sum: "$amountPaise" } } },
  ]).session(session);
  if (!Number.isSafeInteger((row?.total ?? 0) + increase))
    throw new AppError(
      "VALIDATION_ERROR",
      "The wedding expense total is too large.",
      400,
      {
        amountPaise:
          "Enter an amount that keeps the wedding expense total within the supported range.",
      },
    );
}

export async function insertExpense(
  actor: PlanningActor,
  fields: ExpenseInput,
) {
  const mongoose = await ensureExpenseStorage();
  return mongoose.connection.transaction(async (session) => {
    const createdByMembershipId = await lockPlanningWedding(actor, session);
    const event = await linkedEvent(
      actor.weddingId,
      fields.eventId ?? null,
      null,
      session,
    );
    const vendor = await resolveExpenseVendor(
      actor.weddingId,
      fields.vendorId ?? null,
      null,
      session,
    );
    await checkTotal(actor.weddingId, fields.amountPaise, session);
    const [record] = await Expense.create(
      [
        {
          ...fields,
          expenseDate: dateAtMidnight(fields.expenseDate),
          weddingId: actor.weddingId,
          createdByMembershipId,
        },
      ],
      { session },
    );
    return details(record, event, vendor);
  });
}

export async function updateExpenseRecord(
  actor: PlanningActor,
  expenseId: string,
  expectedVersion: number,
  changes: Partial<ExpenseInput>,
) {
  const mongoose = await ensureExpenseStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(actor, session);
    const current = await Expense.findOne({
      _id: expenseId,
      weddingId: actor.weddingId,
    })
      .session(session)
      .lean();
    if (!current) throw missingExpense();
    if ((current.__v ?? 0) !== expectedVersion) throw conflict();
    const previousId = current.eventId ? String(current.eventId) : null;
    const eventId =
      changes.eventId === undefined ? previousId : changes.eventId;
    const event = await linkedEvent(
      actor.weddingId,
      eventId,
      previousId,
      session,
    );
    const previousVendorId = current.vendorId ? String(current.vendorId) : null;
    const vendor = await resolveExpenseVendor(
      actor.weddingId,
      changes.vendorId === undefined ? previousVendorId : changes.vendorId,
      previousVendorId,
      session,
    );
    await checkTotal(
      actor.weddingId,
      (changes.amountPaise ?? current.amountPaise) - current.amountPaise,
      session,
    );
    const record = await Expense.findOneAndUpdate(
      { _id: expenseId, weddingId: actor.weddingId, __v: expectedVersion },
      {
        $set: {
          ...changes,
          ...(changes.expenseDate && {
            expenseDate: dateAtMidnight(changes.expenseDate),
          }),
        },
        $inc: { __v: 1 },
      },
      { session, runValidators: true, returnDocument: "after" },
    ).lean();
    if (!record) throw conflict();
    return details(record, event, vendor);
  });
}

export async function deleteExpenseRecord(
  actor: PlanningActor,
  expenseId: string,
  expectedVersion: number,
) {
  const mongoose = await ensureExpenseStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(actor, session);
    const query = { _id: expenseId, weddingId: actor.weddingId };
    const record = await Expense.findOne(query)
      .session(session)
      .select("__v")
      .lean();
    if (!record) throw missingExpense();
    if ((record.__v ?? 0) !== expectedVersion) throw conflict();
    const result = await Expense.deleteOne(
      { ...query, __v: expectedVersion },
      { session },
    );
    if (result.deletedCount !== 1) throw conflict();
  });
}
