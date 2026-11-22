import "server-only";
import { limitGuestRsvp } from "@/modules/auth/server/rate-limit";
import { ensureAuthStorage } from "@/modules/auth/server/storage";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import { guestIdSchema, guestQuery } from "../contracts";
import {
  invitationToken,
  rsvpInput,
  unavailableInvitation,
} from "../invitation-contracts";
import { listGuests } from "./guest.repository";
import {
  checkRsvp,
  getShareToken,
  readInvitation,
  readRsvpSummary,
  saveRsvp,
} from "./invitation.repository";

export async function getInvitationsView(
  session: string | undefined,
  query: unknown,
) {
  const workspace = await getPlanningWorkspace(session);
  const filters = guestQuery.safeParse(query);
  if (!filters.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Check the invitation filters.",
      400,
    );
  const [list, summary] = await Promise.all([
    listGuests(workspace.wedding.id, filters.data),
    readRsvpSummary(workspace.wedding.id),
  ]);
  return { ...workspace, list, summary, filters: filters.data };
}
export async function getRsvpSummary(session: string | undefined) {
  const { wedding } = await getPlanningWorkspace(session);
  return readRsvpSummary(wedding.id);
}
export async function getGuestInvitationLink(
  session: string | undefined,
  guestId: string,
) {
  const { wedding } = await getPlanningWorkspace(session);
  const id = guestIdSchema.safeParse(guestId);
  if (!id.success) throw new AppError("NOT_FOUND", unavailableInvitation, 404);
  const token = await getShareToken(wedding.id, id.data);
  return { url: new URL(`/invite/${token}`, env.appUrl).toString() };
}
function validToken(token: string) {
  if (!invitationToken.safeParse(token).success)
    throw new AppError("NOT_FOUND", unavailableInvitation, 404);
  return token;
}
export function getPublicInvitation(token: string) {
  return readInvitation(validToken(token));
}
export async function respondToInvitation(rawToken: string, input: unknown) {
  const token = validToken(rawToken);
  const parsed = rsvpInput.safeParse(input);
  if (!parsed.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Choose an RSVP response and enter a valid number of guests.",
      400,
    );
  const guest = await checkRsvp(token, parsed.data);
  await ensureAuthStorage();
  await limitGuestRsvp(token);
  return saveRsvp(token, parsed.data, guest);
}
