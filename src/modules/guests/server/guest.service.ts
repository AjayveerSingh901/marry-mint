import "server-only";
import { listEventsForWedding } from "@/modules/events/server/event.repository";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  guestCreate,
  guestDelete,
  guestIdSchema,
  guestQuery,
  guestUpdate,
} from "../contracts";
import {
  findGuest,
  guestSummaryForWedding,
  listGuests,
  writeGuest,
} from "./guest.repository";

function validate<T>(
  schema: {
    safeParse(input: unknown):
      | { success: true; data: T }
      | {
          success: false;
          error: { issues: { path: PropertyKey[]; message: string }[] };
        };
  },
  input: unknown,
): T {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  throw new AppError(
    "VALIDATION_ERROR",
    "Check the guest details and try again.",
    400,
    Object.fromEntries(
      parsed.error.issues.map((issue) => [
        String(issue.path[0] ?? "form"),
        issue.message,
      ]),
    ),
  );
}
function guestId(id: string) {
  const parsed = guestIdSchema.safeParse(id);
  if (!parsed.success)
    throw new AppError("NOT_FOUND", "Guest group not found.", 404);
  return parsed.data;
}
async function eventChoices(weddingId: string) {
  const events = await listEventsForWedding(weddingId, {
    includeArchived: false,
  });
  return events.map(({ id, name, startsAt, archivedAt }) => ({
    id,
    name,
    startsAt,
    archivedAt,
  }));
}
export async function getGuestList(token: string | undefined, input: unknown) {
  const { wedding } = await getPlanningWorkspace(token);
  return listGuests(wedding.id, validate(guestQuery, input));
}
export async function getGuestsView(token: string | undefined, input: unknown) {
  const workspace = await getPlanningWorkspace(token);
  const id = workspace.wedding.id;
  const filters = validate(guestQuery, input);
  const [list, summary, events] = await Promise.all([
    listGuests(id, filters),
    guestSummaryForWedding(id),
    eventChoices(id),
  ]);
  return { ...workspace, list, summary, events, filters };
}
export async function getGuestForm(token: string | undefined, id?: string) {
  const workspace = await getPlanningWorkspace(token);
  const weddingId = workspace.wedding.id;
  const [guest, events] = await Promise.all([
    id === undefined ? undefined : findGuest(weddingId, guestId(id)),
    eventChoices(weddingId),
  ]);
  return { ...workspace, guest, events };
}
export async function getGuest(token: string | undefined, id: string) {
  const { wedding } = await getPlanningWorkspace(token);
  return findGuest(wedding.id, guestId(id));
}
export async function createGuest(token: string | undefined, input: unknown) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedWeddingId, ...fields } = validate(guestCreate, input);
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen Add guest.",
      409,
    );
  return writeGuest(
    { userId: user.id, weddingId: wedding.id },
    { kind: "create", fields },
  );
}
export async function updateGuest(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedVersion, ...fields } = validate(guestUpdate, input);
  return writeGuest(
    { userId: user.id, weddingId: wedding.id },
    { kind: "update", id: guestId(id), version: expectedVersion, fields },
  );
}
export async function deleteGuest(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedVersion } = validate(guestDelete, input);
  await writeGuest(
    { userId: user.id, weddingId: wedding.id },
    { kind: "delete", id: guestId(id), version: expectedVersion },
  );
}
