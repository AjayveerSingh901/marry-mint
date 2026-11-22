import "server-only";
import { randomBytes } from "node:crypto";
import { getSessionUser, hashAuthValue } from "@/modules/auth/server/session";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { env } from "@/server/config/env";
import { getResendConfig, sendTeamInvitation } from "@/server/email/resend";
import { AppError } from "@/server/http/errors";
import {
  invitationPath,
  inviteInput,
  memberRoleInput,
  memberToken,
  roleLabels,
  teamId,
} from "../contracts";
import {
  cancelFailedDelivery,
  changeTeamMembership,
  inspectInvitation,
  joinInvitation,
  listMembers,
  listPending,
  reserveInvitation,
  revokeInvitation,
} from "./team.repository";

export function teamPage(value: unknown) {
  if (typeof value !== "string" || !/^\d{1,6}$/.test(value)) return 1;
  return Math.max(1, Math.min(100000, Number(value)));
}
export async function getTeamMembers(token: string | undefined) {
  const { wedding } = await getPlanningWorkspace(token);
  return listMembers(wedding.id);
}
export async function getAdminWorkspace(token: string | undefined) {
  const workspace = await getPlanningWorkspace(token);
  if (workspace.wedding.role !== "ADMIN")
    throw new AppError(
      "FORBIDDEN",
      "Only Admins can manage the wedding team.",
      403,
    );
  return workspace;
}
export async function getPendingInvites(
  token: string | undefined,
  page: number,
) {
  const { wedding } = await getAdminWorkspace(token);
  return listPending(wedding.id, page);
}
function parseMembershipId(id: string) {
  const parsed = teamId.safeParse(id);
  if (!parsed.success)
    throw new AppError("NOT_FOUND", "Team member not found.", 404);
  return parsed.data;
}
export async function updateMemberRole(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getAdminWorkspace(token);
  const membershipId = parseMembershipId(id);
  const parsed = memberRoleInput.safeParse(input);
  if (!parsed.success)
    throw new AppError("VALIDATION_ERROR", "Choose Admin or Manager.", 400);
  return changeTeamMembership(
    { userId: user.id, weddingId: wedding.id },
    membershipId,
    parsed.data,
  );
}
export async function removeMember(token: string | undefined, id: string) {
  const { user, wedding } = await getAdminWorkspace(token);
  await changeTeamMembership(
    { userId: user.id, weddingId: wedding.id },
    parseMembershipId(id),
    { remove: true },
  );
}
export async function getTeamView(token: string | undefined, page: number) {
  const workspace = await getPlanningWorkspace(token);
  const [members, pending] = await Promise.all([
    listMembers(workspace.wedding.id),
    workspace.wedding.role === "ADMIN"
      ? listPending(workspace.wedding.id, page)
      : null,
  ]);
  return { ...workspace, members, pending };
}
export async function inviteMember(
  session: string | undefined,
  input: unknown,
) {
  const { user, wedding } = await getAdminWorkspace(session);
  const parsed = inviteInput.safeParse(input);
  if (!parsed.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Enter a valid email and choose a role.",
      400,
    );
  const { expectedWeddingId, email, role } = parsed.data;
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen the invite form.",
      409,
    );
  const config = getResendConfig();
  const token = randomBytes(32).toString("base64url");
  const { weddingName, ...invitation } = await reserveInvitation(
    { userId: user.id, weddingId: wedding.id },
    { email, role, tokenHash: hashAuthValue("member-invitation", token) },
  );
  const url = new URL(invitationPath(token), env.appUrl).toString();
  const sent = await sendTeamInvitation(config, {
    email,
    url,
    role: roleLabels[role],
    wedding: weddingName,
    id: invitation.id,
  });
  if (!sent.ok) {
    const canceled = await cancelFailedDelivery(wedding.id, invitation.id);
    throw new AppError(
      "EMAIL_DELIVERY_FAILED",
      `${sent.message} ${canceled ? "This link was canceled." : "Check Wedding Team before trying again."}`,
      502,
    );
  }
  return invitation;
}
export async function revokeMemberInvite(
  token: string | undefined,
  id: string,
) {
  const { user, wedding } = await getAdminWorkspace(token);
  const parsed = teamId.safeParse(id);
  if (!parsed.success)
    throw new AppError("NOT_FOUND", "Invitation not found.", 404);
  await revokeInvitation(
    { userId: user.id, weddingId: wedding.id },
    parsed.data,
  );
}
export async function viewMemberInvite(token: string, session?: string) {
  if (!memberToken.safeParse(token).success)
    return { state: "UNAVAILABLE" as const, signedIn: false };
  const user = await getSessionUser(session);
  const view = await inspectInvitation(
    hashAuthValue("member-invitation", token),
    user,
  );
  return { ...view, signedIn: Boolean(user) };
}
export async function acceptMemberInvite(
  token: string,
  session: string | undefined,
) {
  const user = await getSessionUser(session);
  if (!user)
    throw new AppError("UNAUTHORIZED", "Sign in to join this wedding.", 401);
  if (!memberToken.safeParse(token).success)
    throw new AppError("INVALID_TOKEN", "This invitation is unavailable.", 404);
  return joinInvitation(hashAuthValue("member-invitation", token), user);
}
