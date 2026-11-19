import "server-only";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  eventArchiveSchema,
  eventCreateSchema,
  eventQuerySchema,
  eventSchema,
  eventUpdateSchema,
  objectIdSchema,
} from "../contracts";
import {
  archiveEventRecord,
  findEventForWedding,
  insertEvent,
  listEventsForWedding,
  replaceEvent,
} from "./event.repository";

export const getEventWorkspace = getPlanningWorkspace;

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
      "Please check the event details.",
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

export async function listEvents(
  token: string | undefined,
  query: unknown = {},
) {
  return (await getEventsView(token, query)).events;
}

export async function getEventsView(
  token: string | undefined,
  query: unknown = {},
) {
  const workspace = await getEventWorkspace(token);
  const events = await listEventsForWedding(
    workspace.wedding.id,
    validate(eventQuerySchema.safeParse(query)),
  );
  return { ...workspace, events };
}

export async function getEvent(token: string | undefined, eventId: string) {
  return (await getEventView(token, eventId)).event;
}

export async function getEventView(token: string | undefined, eventId: string) {
  const workspace = await getEventWorkspace(token);
  if (!objectIdSchema.safeParse(eventId).success)
    throw new AppError("NOT_FOUND", "Event not found.", 404);
  const event = await findEventForWedding(workspace.wedding.id, eventId);
  return { ...workspace, event };
}

export async function createEvent(token: string | undefined, input: unknown) {
  const { user, wedding } = await getEventWorkspace(token);
  const { expectedWeddingId, ...fields } = validate(
    eventCreateSchema.safeParse(input),
  );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen Add event.",
      409,
    );
  return insertEvent({ userId: user.id, weddingId: wedding.id }, fields);
}

export async function updateEvent(
  token: string | undefined,
  eventId: string,
  input: unknown,
) {
  const { user, wedding } = await getEventWorkspace(token);
  if (!objectIdSchema.safeParse(eventId).success)
    throw new AppError("NOT_FOUND", "Event not found.", 404);
  const { expectedVersion, ...changes } = validate(
    eventUpdateSchema.safeParse(input),
  );
  const existing = await findEventForWedding(wedding.id, eventId);
  if (existing.archivedAt || existing.version !== expectedVersion)
    throw new AppError(
      "CONFLICT",
      "This event changed or was archived. Reload it before saving.",
      409,
    );
  const {
    id: _id,
    version: _version,
    archivedAt: _archivedAt,
    ...fields
  } = existing;
  const merged = validate(eventSchema.safeParse({ ...fields, ...changes }));
  return replaceEvent(
    { userId: user.id, weddingId: wedding.id },
    eventId,
    merged,
    expectedVersion,
  );
}

export async function archiveEvent(
  token: string | undefined,
  eventId: string,
  input: unknown,
) {
  const { user, wedding } = await getEventWorkspace(token);
  if (!objectIdSchema.safeParse(eventId).success)
    throw new AppError("NOT_FOUND", "Event not found.", 404);
  const { expectedVersion } = validate(eventArchiveSchema.safeParse(input));
  return archiveEventRecord(
    { userId: user.id, weddingId: wedding.id },
    eventId,
    expectedVersion,
  );
}
