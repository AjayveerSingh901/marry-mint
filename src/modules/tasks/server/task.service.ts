import "server-only";
import { listEventsForWedding } from "@/modules/events/server/event.repository";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  taskCreateSchema,
  taskDeleteSchema,
  taskFieldsSchema,
  taskIdSchema,
  taskQuerySchema,
  taskUpdateSchema,
} from "../contracts";
import {
  deleteTaskRecord,
  findTaskForWedding,
  insertTask,
  listTasksForWedding,
  replaceTask,
} from "./task.repository";

export const getTaskWorkspace = getPlanningWorkspace;
function validate<T>(
  result:
    | { success: true; data: T }
    | {
        success: false;
        error: { issues: { path: PropertyKey[]; message: string }[] };
      },
): T {
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check the task details.",
      400,
      Object.fromEntries(
        result.error.issues.map((issue) => [
          String(issue.path[0] ?? "form"),
          issue.message,
        ]),
      ),
    );
  return result.data;
}
function validId(id: string) {
  if (!taskIdSchema.safeParse(id).success)
    throw new AppError("NOT_FOUND", "Task not found.", 404);
}
export async function getTasksView(
  token: string | undefined,
  query: unknown = {},
) {
  const workspace = await getTaskWorkspace(token);
  const filters = validate(taskQuerySchema.safeParse(query));
  return {
    ...workspace,
    ...(await listTasksForWedding(workspace.wedding.id, filters)),
    filters,
  };
}
export async function getTaskFormView(
  token: string | undefined,
  taskId?: string,
) {
  const workspace = await getTaskWorkspace(token);
  if (taskId) validId(taskId);
  const task = taskId
    ? await findTaskForWedding(workspace.wedding.id, taskId)
    : undefined;
  const events = await listEventsForWedding(workspace.wedding.id, {
    includeArchived: false,
  });
  return {
    ...workspace,
    task,
    events: events.map(({ id, name, startsAt }) => ({ id, name, startsAt })),
  };
}
export async function getTask(token: string | undefined, taskId: string) {
  const { wedding } = await getTaskWorkspace(token);
  validId(taskId);
  return findTaskForWedding(wedding.id, taskId);
}
export async function createTask(
  token: string | undefined,
  input: unknown,
  now = new Date(),
) {
  const { user, wedding } = await getTaskWorkspace(token);
  const { expectedWeddingId, ...fields } = validate(
    taskCreateSchema.safeParse(input),
  );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen Add task.",
      409,
    );
  const created = await insertTask(
    { userId: user.id, weddingId: wedding.id },
    fields,
    now,
  );
  return findTaskForWedding(wedding.id, created.id);
}
export async function updateTask(
  token: string | undefined,
  taskId: string,
  input: unknown,
  now = new Date(),
) {
  const { user, wedding } = await getTaskWorkspace(token);
  validId(taskId);
  const { expectedVersion, ...changes } = validate(
    taskUpdateSchema.safeParse(input),
  );
  const existing = await findTaskForWedding(wedding.id, taskId);
  if (existing.version !== expectedVersion)
    throw new AppError(
      "CONFLICT",
      "This task changed. Reload it before saving.",
      409,
    );
  const fields = validate(
    taskFieldsSchema.safeParse({
      title: existing.title,
      description: existing.description,
      eventId: existing.eventId,
      dueDate: existing.dueDate,
      status: existing.status,
      ...changes,
    }),
  );
  await replaceTask(
    { userId: user.id, weddingId: wedding.id },
    taskId,
    fields,
    expectedVersion,
    now,
  );
  return findTaskForWedding(wedding.id, taskId);
}
export async function deleteTask(
  token: string | undefined,
  taskId: string,
  input: unknown,
) {
  const { user, wedding } = await getTaskWorkspace(token);
  validId(taskId);
  const { expectedVersion } = validate(taskDeleteSchema.safeParse(input));
  return deleteTaskRecord(
    { userId: user.id, weddingId: wedding.id },
    taskId,
    expectedVersion,
  );
}
