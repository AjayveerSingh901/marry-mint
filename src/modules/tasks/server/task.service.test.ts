import { beforeEach, expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import { listEventsForWedding } from "@/modules/events/server/event.repository";
import { AppError } from "@/server/http/errors";
import {
  createTask,
  deleteTask,
  getTask,
  getTaskFormView,
  getTasksView,
  updateTask,
} from "./task.service";
import {
  deleteTaskRecord,
  findTaskForWedding,
  insertTask,
  listTasksForWedding,
  replaceTask,
} from "./task.repository";
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));
vi.mock("@/modules/events/server/event.repository", () => ({
  listEventsForWedding: vi.fn(),
}));
vi.mock("./task.repository", () => ({
  deleteTaskRecord: vi.fn(),
  findTaskForWedding: vi.fn(),
  insertTask: vi.fn(),
  listTasksForWedding: vi.fn(),
  replaceTask: vi.fn(),
}));
const weddingId = "a".repeat(24),
  taskId = "b".repeat(24),
  eventId = "c".repeat(24);
const actor = { userId: "user", weddingId };
const record = {
  id: taskId,
  title: "Book henna artist",
  description: "Notes",
  status: "COMPLETED" as const,
  completedAt: "2030-01-01T00:00:00Z",
  eventId,
  event: { id: eventId, name: "Mehendi", archivedAt: "2030-02-01T00:00:00Z" },
  dueDate: "2030-02-13T18:30:00.123Z",
  version: 2,
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getWeddingWorkspace).mockResolvedValue({
    user: { id: actor.userId },
    wedding: { id: weddingId, role: "ADMIN", timeZone: "Asia/Kolkata" },
  } as never);
  vi.mocked(findTaskForWedding).mockResolvedValue(record);
  vi.mocked(insertTask).mockResolvedValue(record);
  vi.mocked(listTasksForWedding).mockResolvedValue({
    tasks: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    counts: { all: 0, todo: 0, completed: 0 },
  });
  vi.mocked(listEventsForWedding).mockResolvedValue([]);
});
it("rejects signed-out and no-wedding requests before task reads or writes", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce(null);
  await expect(getTasksView(undefined)).rejects.toMatchObject({
    code: "UNAUTHORIZED",
  });
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
    user: {},
    wedding: null,
  } as never);
  await expect(createTask("token", {})).rejects.toMatchObject({
    code: "NO_WEDDING",
  });
  expect(insertTask).not.toHaveBeenCalled();
  expect(listTasksForWedding).not.toHaveBeenCalled();
});
it.each(["ADMIN", "MANAGER"])(
  "allows %s and scopes writes to the current membership",
  async (role) => {
    vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
      user: { id: "user" },
      wedding: { id: weddingId, role },
    } as never);
    const now = new Date();
    await createTask(
      "token",
      { title: "Task", expectedWeddingId: weddingId },
      now,
    );
    expect(insertTask).toHaveBeenCalledWith(actor, { title: "Task" }, now);
  },
);
it("rejects unsupported roles and stale creation preconditions", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
    user: {},
    wedding: { role: "GUEST" },
  } as never);
  await expect(getTasksView("token")).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await expect(
    createTask("token", { title: "Task", expectedWeddingId: "d".repeat(24) }),
  ).rejects.toMatchObject({ code: "WEDDING_CHANGED" });
  expect(insertTask).not.toHaveBeenCalled();
});
it("bounds pagination and only queries the authorized wedding", async () => {
  await getTasksView("token", { status: "TODO", page: "2", limit: "10" });
  expect(listTasksForWedding).toHaveBeenCalledWith(weddingId, {
    status: "TODO",
    page: 2,
    limit: 10,
  });
  await expect(
    getTasksView("token", { weddingId: "other" }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
});
it("rejects malformed and unavailable IDs without leaking another wedding", async () => {
  await expect(getTask("token", "invalid")).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(findTaskForWedding).not.toHaveBeenCalled();
  vi.mocked(findTaskForWedding).mockRejectedValueOnce(
    new AppError("NOT_FOUND", "Task not found.", 404),
  );
  await expect(getTask("token", taskId)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(findTaskForWedding).toHaveBeenCalledWith(weddingId, taskId);
});
it("passes merged fields, preserves date precision and status for metadata edits", async () => {
  const now = new Date();
  await updateTask(
    "token",
    taskId,
    { expectedVersion: 2, title: "Updated" },
    now,
  );
  expect(replaceTask).toHaveBeenCalledWith(
    actor,
    taskId,
    {
      title: "Updated",
      description: record.description,
      eventId,
      dueDate: record.dueDate,
      status: "COMPLETED",
    },
    2,
    now,
  );
});
it("clears optional fields and permits reopening", async () => {
  await updateTask("token", taskId, {
    expectedVersion: 2,
    eventId: null,
    dueDate: null,
    description: "",
    status: "TODO",
  });
  expect(replaceTask).toHaveBeenCalledWith(
    actor,
    taskId,
    expect.objectContaining({
      eventId: null,
      dueDate: null,
      description: "",
      status: "TODO",
    }),
    2,
    expect.any(Date),
  );
});
it("rejects stale edits and completion timestamp injection", async () => {
  await expect(
    updateTask("token", taskId, { title: "Old edit", expectedVersion: 1 }),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  await expect(
    updateTask("token", taskId, { completedAt: null, expectedVersion: 2 }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  expect(replaceTask).not.toHaveBeenCalled();
});
it("loads only active same-wedding event choices while retaining archived references", async () => {
  const result = await getTaskFormView("token", taskId);
  expect(result.task?.event?.archivedAt).toBeTruthy();
  expect(listEventsForWedding).toHaveBeenCalledWith(weddingId, {
    includeArchived: false,
  });
});
it("requires explicit delete confirmation and passes the expected version", async () => {
  await expect(
    deleteTask("token", taskId, { expectedVersion: 2 }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  await deleteTask("token", taskId, {
    expectedVersion: 2,
    confirmation: "DELETE",
  });
  expect(deleteTaskRecord).toHaveBeenCalledWith(actor, taskId, 2);
});
