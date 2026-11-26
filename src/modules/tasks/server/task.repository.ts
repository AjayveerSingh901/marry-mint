import "server-only";
import type { ClientSession, Types } from "mongoose";
import { Event } from "@/modules/events/server/model";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { AppError } from "@/server/http/errors";
import type { TaskDetails, TaskFilters, TaskInput } from "../contracts";
import { taskIsOverdue } from "../dates";
import { Task, type TaskRecord } from "./model";
import { ensureTaskStorage } from "./storage";

type Record = TaskRecord & { _id: Types.ObjectId; __v?: number };
type Actor = { userId: string; weddingId: string };
function details(record: Record): TaskDetails {
  return {
    id: String(record._id),
    version: record.__v ?? 0,
    title: record.title,
    description: record.description,
    status: record.status as TaskDetails["status"],
    eventId: record.eventId ? String(record.eventId) : null,
    event: null,
    dueDate: record.dueDate?.toISOString() ?? null,
    completedAt: record.completedAt?.toISOString() ?? null,
  };
}
async function withEvents(weddingId: string, records: Record[]) {
  const tasks = records.map(details);
  const ids = [
    ...new Set(tasks.flatMap((task) => (task.eventId ? [task.eventId] : []))),
  ];
  if (!ids.length) return tasks;
  const events = await Event.find({ weddingId, _id: { $in: ids } })
    .select("name archivedAt")
    .lean();
  const byId = new Map(
    events.map((event) => [
      String(event._id),
      {
        id: String(event._id),
        name: event.name,
        archivedAt: event.archivedAt?.toISOString() ?? null,
      },
    ]),
  );
  return tasks.map((task) => ({
    ...task,
    event: task.eventId ? (byId.get(task.eventId) ?? null) : null,
  }));
}
async function lockWedding(actor: Actor, session: ClientSession) {
  const member = await WeddingMembership.findOne({
    userId: actor.userId,
    weddingId: actor.weddingId,
    role: { $in: ["ADMIN", "MANAGER"] },
  })
    .session(session)
    .select("_id")
    .lean();
  if (!member) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  const parent = await Wedding.findOneAndUpdate(
    { _id: actor.weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  )
    .select("_id")
    .lean();
  if (!parent) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
}
async function validateEvent(
  weddingId: string,
  eventId: string | null | undefined,
  previousId: string | null,
  session: ClientSession,
) {
  if (!eventId || eventId === previousId) return;
  const event = await Event.findOne({
    _id: eventId,
    weddingId,
    archivedAt: null,
  })
    .session(session)
    .select("_id")
    .lean();
  if (!event)
    throw new AppError(
      "NOT_FOUND",
      "The selected event is no longer available. Choose another event.",
      404,
    );
}
export async function listTasksForWedding(
  weddingId: string,
  filters: TaskFilters,
) {
  await ensureTaskStorage();
  const query = {
    weddingId,
    ...(filters.status ? { status: filters.status } : {}),
  };
  const [records, total, all, completed] = await Promise.all([
    Task.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    Task.countDocuments(query),
    Task.countDocuments({ weddingId }),
    Task.countDocuments({ weddingId, status: "COMPLETED" }),
  ]);
  return {
    tasks: await withEvents(weddingId, records),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
    counts: { all, todo: Math.max(0, all - completed), completed },
  };
}
export async function upcomingTasksForWedding(weddingId: string) {
  await ensureTaskStorage();
  const records = await Task.find({
    weddingId,
    status: "TODO",
    dueDate: { $ne: null },
  })
    .sort({ dueDate: 1, _id: 1 })
    .limit(3)
    .lean();
  return withEvents(weddingId, records);
}
export async function overdueTasksForWedding(
  weddingId: string,
  timeZone: string,
  now = new Date(),
) {
  await ensureTaskStorage();
  const candidates = await Task.find({
    weddingId,
    status: "TODO",
    dueDate: { $lt: now },
  })
    .sort({ dueDate: 1, _id: 1 })
    .lean();
  // An instant earlier today still belongs to the current wedding calendar day.
  return withEvents(
    weddingId,
    candidates.filter((task) =>
      taskIsOverdue(
        { status: task.status, dueDate: task.dueDate?.toISOString() ?? null },
        timeZone,
        now,
      ),
    ),
  );
}
export async function findTaskForWedding(weddingId: string, taskId: string) {
  await ensureTaskStorage();
  const record = await Task.findOne({ _id: taskId, weddingId }).lean();
  if (!record) throw new AppError("NOT_FOUND", "Task not found.", 404);
  return (await withEvents(weddingId, [record]))[0];
}
export async function insertTask(actor: Actor, fields: TaskInput, now: Date) {
  const mongoose = await ensureTaskStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    await validateEvent(actor.weddingId, fields.eventId, null, session);
    const [record] = await Task.create(
      [
        {
          ...fields,
          weddingId: actor.weddingId,
          completedAt: fields.status === "COMPLETED" ? now : null,
        },
      ],
      { session },
    );
    return details(record);
  });
}
export async function replaceTask(
  actor: Actor,
  taskId: string,
  fields: TaskInput,
  expectedVersion: number,
  now: Date,
) {
  const mongoose = await ensureTaskStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    const current = await Task.findOne({
      _id: taskId,
      weddingId: actor.weddingId,
    })
      .session(session)
      .lean();
    if (!current) throw new AppError("NOT_FOUND", "Task not found.", 404);
    if ((current.__v ?? 0) !== expectedVersion) throw conflict();
    await validateEvent(
      actor.weddingId,
      fields.eventId,
      current.eventId ? String(current.eventId) : null,
      session,
    );
    const completedAt =
      fields.status === "COMPLETED"
        ? current.status === "COMPLETED"
          ? current.completedAt
          : now
        : null;
    const updated = await Task.findOneAndUpdate(
      { _id: taskId, weddingId: actor.weddingId, __v: expectedVersion },
      { $set: { ...fields, completedAt }, $inc: { __v: 1 } },
      { session, runValidators: true, returnDocument: "after" },
    ).lean();
    if (!updated) throw conflict();
    return details(updated);
  });
}
export async function deleteTaskRecord(
  actor: Actor,
  taskId: string,
  expectedVersion: number,
) {
  const mongoose = await ensureTaskStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockWedding(actor, session);
    const current = await Task.findOne({
      _id: taskId,
      weddingId: actor.weddingId,
    })
      .session(session)
      .select("__v")
      .lean();
    if (!current) throw new AppError("NOT_FOUND", "Task not found.", 404);
    if ((current.__v ?? 0) !== expectedVersion) throw conflict();
    const removed = await Task.deleteOne(
      { _id: taskId, weddingId: actor.weddingId, __v: expectedVersion },
      { session },
    );
    if (removed.deletedCount !== 1) throw conflict();
    return { success: true };
  });
}
function conflict() {
  return new AppError(
    "CONFLICT",
    "This task changed. Reload it before trying again.",
    409,
  );
}
