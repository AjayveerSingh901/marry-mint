import { beforeEach, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { Event } from "@/modules/events/server/model";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { Task } from "./model";
import { ensureTaskStorage } from "./storage";
import {
  deleteTaskRecord,
  findTaskForWedding,
  insertTask,
  listTasksForWedding,
  overdueTasksForWedding,
  replaceTask,
  upcomingTasksForWedding,
} from "./task.repository";
vi.mock("./storage", () => ({ ensureTaskStorage: vi.fn() }));
const actor = { userId: "u", weddingId: "a".repeat(24) },
  taskId = "b".repeat(24),
  eventId = "c".repeat(24);
const session = { id: "session" };
const now = new Date("2030-02-01T00:00:00Z");
const record = {
  _id: new Types.ObjectId(taskId),
  weddingId: new Types.ObjectId(actor.weddingId),
  title: "Book artist",
  description: "",
  eventId: new Types.ObjectId(eventId),
  dueDate: now,
  status: "TODO",
  completedAt: null,
  __v: 2,
};
function query(value: unknown) {
  const result = {
    lean: vi.fn(async () => value),
    sort: vi.fn(),
    skip: vi.fn(),
    limit: vi.fn(),
    session: vi.fn(),
    select: vi.fn(),
  };
  for (const fn of [
    result.sort,
    result.skip,
    result.limit,
    result.session,
    result.select,
  ])
    fn.mockReturnValue(result);
  return result;
}
beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(ensureTaskStorage).mockResolvedValue({
    connection: {
      transaction: (work: (session: unknown) => unknown) => work(session),
    },
  } as never);
  vi.spyOn(WeddingMembership, "findOne").mockReturnValue(
    query({ _id: "member" }) as never,
  );
  vi.spyOn(Wedding, "findOneAndUpdate").mockReturnValue(
    query({ _id: actor.weddingId }) as never,
  );
  vi.spyOn(Task, "findOne").mockReturnValue(query(record) as never);
  vi.spyOn(Task, "find").mockReturnValue(query([record]) as never);
  vi.spyOn(Task, "countDocuments").mockResolvedValue(1);
  vi.spyOn(Task, "findOneAndUpdate").mockReturnValue(query(record) as never);
  vi.spyOn(Task, "create").mockResolvedValue([record] as never);
  vi.spyOn(Task, "deleteOne").mockResolvedValue({ deletedCount: 1 } as never);
  vi.spyOn(Event, "findOne").mockReturnValue(query({ _id: eventId }) as never);
  vi.spyOn(Event, "find").mockReturnValue(
    query([{ _id: eventId, name: "Mehendi", archivedAt: now }]) as never,
  );
});
it("scopes task and event-summary reads and excludes private tenant fields", async () => {
  const result = await findTaskForWedding(actor.weddingId, taskId);
  expect(Task.findOne).toHaveBeenCalledWith({
    _id: taskId,
    weddingId: actor.weddingId,
  });
  expect(Event.find).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    _id: { $in: [eventId] },
  });
  expect(result.event).toMatchObject({
    name: "Mehendi",
    archivedAt: now.toISOString(),
  });
  expect(result).not.toHaveProperty("weddingId");
});
it("returns NOT_FOUND for another wedding's task", async () => {
  vi.mocked(Task.findOne).mockReturnValue(query(null) as never);
  await expect(
    findTaskForWedding(actor.weddingId, taskId),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});
it("paginates newest-first with stable tie-breaker and scoped counts", async () => {
  const chain = query([record]);
  vi.mocked(Task.find).mockReturnValue(chain as never);
  await listTasksForWedding(actor.weddingId, {
    status: "TODO",
    page: 2,
    limit: 20,
  });
  expect(Task.find).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    status: "TODO",
  });
  expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
  expect(chain.skip).toHaveBeenCalledWith(20);
  expect(chain.limit).toHaveBeenCalledWith(20);
  expect(Task.countDocuments).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    status: "COMPLETED",
  });
});
it("selects three nearest incomplete dated tasks including overdue work", async () => {
  const chain = query([record]);
  vi.mocked(Task.find).mockReturnValue(chain as never);
  await upcomingTasksForWedding(actor.weddingId);
  expect(Task.find).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    status: "TODO",
    dueDate: { $ne: null },
  });
  expect(chain.sort).toHaveBeenCalledWith({ dueDate: 1, _id: 1 });
  expect(chain.limit).toHaveBeenCalledWith(3);
});
it("finds overdue incomplete tasks for the wedding and excludes deadlines from today", async () => {
  const currentTime = new Date("2030-02-13T19:30:00Z");
  const yesterday = new Date("2030-02-12T18:30:00Z");
  const today = new Date("2030-02-13T18:30:00Z");
  const chain = query([
    { ...record, dueDate: yesterday },
    { ...record, dueDate: today },
  ]);
  vi.mocked(Task.find).mockReturnValue(chain as never);

  const tasks = await overdueTasksForWedding(
    actor.weddingId,
    "Asia/Kolkata",
    currentTime,
  );

  expect(Task.find).toHaveBeenCalledWith({
    weddingId: actor.weddingId,
    status: "TODO",
    dueDate: { $lt: currentTime },
  });
  expect(chain.sort).toHaveBeenCalledWith({ dueDate: 1, _id: 1 });
  expect(tasks.map((task) => task.dueDate)).toEqual([yesterday.toISOString()]);
});
it("validates new event links inside the parent-locked transaction", async () => {
  await insertTask(actor, { title: "Task", eventId }, now);
  expect(Event.findOne).toHaveBeenCalledWith({
    _id: eventId,
    weddingId: actor.weddingId,
    archivedAt: null,
  });
  expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: actor.weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  );
  expect(Task.create).toHaveBeenCalledWith(
    [
      expect.objectContaining({
        weddingId: actor.weddingId,
        completedAt: null,
      }),
    ],
    { session },
  );
});
it("rejects cross-wedding or archived new event links without inserting", async () => {
  vi.mocked(Event.findOne).mockReturnValue(query(null) as never);
  await expect(
    insertTask(actor, { title: "Task", eventId }, now),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(Task.create).not.toHaveBeenCalled();
});
it("permits retaining an archived link, and sets completion time on transition", async () => {
  await replaceTask(
    actor,
    taskId,
    { title: "Task", eventId, status: "COMPLETED" },
    2,
    now,
  );
  expect(Event.findOne).not.toHaveBeenCalled();
  expect(Task.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: taskId, weddingId: actor.weddingId, __v: 2 },
    { $set: expect.objectContaining({ completedAt: now }), $inc: { __v: 1 } },
    expect.objectContaining({ session, runValidators: true }),
  );
});
it("preserves completedAt on metadata edits and clears it on reopen", async () => {
  const completion = new Date("2030-01-01T00:00:00Z");
  vi.mocked(Task.findOne).mockReturnValue(
    query({ ...record, status: "COMPLETED", completedAt: completion }) as never,
  );
  await replaceTask(
    actor,
    taskId,
    { title: "Updated", status: "COMPLETED", eventId: null },
    2,
    now,
  );
  expect(Task.findOneAndUpdate).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({
      $set: expect.objectContaining({ completedAt: completion, eventId: null }),
    }),
    expect.anything(),
  );
  await replaceTask(
    actor,
    taskId,
    { title: "Updated", status: "TODO" },
    2,
    now,
  );
  expect(Task.findOneAndUpdate).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({
      $set: expect.objectContaining({ completedAt: null }),
    }),
    expect.anything(),
  );
});
it("sets completion time for an already-completed creation", async () => {
  await insertTask(actor, { title: "Task", status: "COMPLETED" }, now);
  expect(Task.create).toHaveBeenCalledWith(
    [expect.objectContaining({ completedAt: now })],
    { session },
  );
});
it("rejects lost membership or an archived parent before writes", async () => {
  vi.mocked(WeddingMembership.findOne).mockReturnValueOnce(
    query(null) as never,
  );
  await expect(insertTask(actor, { title: "Task" }, now)).rejects.toMatchObject(
    { code: "NOT_FOUND" },
  );
  vi.mocked(Wedding.findOneAndUpdate).mockReturnValueOnce(query(null) as never);
  await expect(deleteTaskRecord(actor, taskId, 2)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(Task.create).not.toHaveBeenCalled();
  expect(Task.deleteOne).not.toHaveBeenCalled();
});
it("rejects stale update/delete versions before changing a record", async () => {
  await expect(
    replaceTask(actor, taskId, { title: "Task" }, 1, now),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  await expect(deleteTaskRecord(actor, taskId, 1)).rejects.toMatchObject({
    code: "CONFLICT",
  });
  expect(Task.findOneAndUpdate).not.toHaveBeenCalled();
  expect(Task.deleteOne).not.toHaveBeenCalled();
});
it("returns a conflict for an atomic update or delete race", async () => {
  vi.mocked(Task.findOneAndUpdate).mockReturnValue(query(null) as never);
  await expect(
    replaceTask(actor, taskId, { title: "Task", status: "TODO" }, 2, now),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  vi.mocked(Task.deleteOne).mockResolvedValue({ deletedCount: 0 } as never);
  await expect(deleteTaskRecord(actor, taskId, 2)).rejects.toMatchObject({
    code: "CONFLICT",
  });
});
it("hard deletes only the matching tenant/id/version inside the transaction", async () => {
  expect(await deleteTaskRecord(actor, taskId, 2)).toEqual({ success: true });
  expect(Task.deleteOne).toHaveBeenCalledWith(
    { _id: taskId, weddingId: actor.weddingId, __v: 2 },
    { session },
  );
});
