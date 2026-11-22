import "server-only";
import type { ClientSession } from "mongoose";
import { User } from "@/modules/auth/server/models";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { AppError } from "@/server/http/errors";
import type { InviteState, TeamRole } from "../contracts";
import { TeamInvitation } from "./model";
import { ensureTeamStorage } from "./storage";

type Actor = { userId: string; weddingId: string };
type InviteUser = { id: string; email: string };
const unavailable = () =>
  new AppError("INVALID_TOKEN", "This invitation is unavailable.", 404);
export function inviteState(
  invitation: { status: string; expiresAt: Date },
  now: Date,
): InviteState {
  if (invitation.status === "ACCEPTED") return "USED";
  if (invitation.status === "REVOKED") return "REVOKED";
  if (invitation.expiresAt <= now || invitation.status === "EXPIRED")
    return "EXPIRED";
  return invitation.status === "PENDING" ? "READY" : "UNAVAILABLE";
}
function ensureReady(state: InviteState) {
  if (state === "READY") return;
  if (state === "EXPIRED")
    throw new AppError(
      "TOKEN_EXPIRED",
      "This invitation has expired. Ask an Admin for a new one.",
      410,
    );
  if (state === "REVOKED")
    throw new AppError(
      "INVITATION_REVOKED",
      "An Admin canceled this invitation.",
      410,
    );
  if (state === "USED")
    throw new AppError(
      "INVITATION_ALREADY_ACCEPTED",
      "This invitation has already been used.",
      409,
    );
  throw unavailable();
}
async function activeWedding(weddingId: string, session: ClientSession) {
  return Wedding.findOneAndUpdate(
    { _id: weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  )
    .select("brideName groomName createdByUserId")
    .lean();
}
async function lockAdmin(actor: Actor, session: ClientSession) {
  const admin = await WeddingMembership.findOne({
    userId: actor.userId,
    weddingId: actor.weddingId,
    role: "ADMIN",
  })
    .session(session)
    .select("_id")
    .lean();
  if (!admin)
    throw new AppError(
      "FORBIDDEN",
      "Only Admins can manage the wedding team.",
      403,
    );
  const wedding = await activeWedding(actor.weddingId, session);
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  return wedding;
}
export async function listMembers(weddingId: string) {
  await ensureTeamStorage();
  const [memberships, wedding] = await Promise.all([
    WeddingMembership.find({ weddingId }).sort({ joinedAt: 1, _id: 1 }).lean(),
    Wedding.findOne({ _id: weddingId, deletedAt: null })
      .select("createdByUserId")
      .lean(),
  ]);
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  const users = await User.find({
    _id: { $in: memberships.map((member) => member.userId) },
  })
    .select("name email")
    .lean();
  const userById = new Map(users.map((user) => [String(user._id), user]));
  return memberships.flatMap((member) => {
    const user = userById.get(String(member.userId));
    if (!user) return [];
    return [
      {
        membershipId: String(member._id),
        user: { id: String(user._id), name: user.name, email: user.email },
        role: member.role as TeamRole,
        joinedAt: member.joinedAt.toISOString(),
        isCreator: String(member.userId) === String(wedding.createdByUserId),
      },
    ];
  });
}

export async function changeTeamMembership(
  actor: Actor,
  membershipId: string,
  change: { role: TeamRole } | { remove: true },
) {
  const mongoose = await ensureTeamStorage();
  return mongoose.connection.transaction(async (session) => {
    // Role changes and removals contend on the same wedding write as invites,
    // archival, and planning mutations that recheck the actor's membership.
    const wedding = await lockAdmin(actor, session);
    const identity = { _id: membershipId, weddingId: actor.weddingId };
    const member = await WeddingMembership.findOne(identity)
      .session(session)
      .select("role userId")
      .lean();
    if (!member) throw new AppError("NOT_FOUND", "Team member not found.", 404);
    if ("role" in change && member.role === change.role)
      return { role: change.role };
    if (
      member.role === "ADMIN" &&
      (await WeddingMembership.countDocuments({
        weddingId: actor.weddingId,
        role: "ADMIN",
      }).session(session)) <= 1
    )
      throw new AppError(
        "LAST_ADMIN",
        "The wedding needs at least one Admin.",
        409,
      );
    if (String(member.userId) === String(wedding.createdByUserId))
      throw new AppError(
        "CREATOR_PROTECTED",
        "The wedding creator must remain an Admin.",
        403,
      );
    if ("remove" in change) {
      const result = await WeddingMembership.deleteOne(identity, { session });
      if (!result.deletedCount)
        throw new AppError("NOT_FOUND", "Team member not found.", 404);
      return { success: true };
    }
    const result = await WeddingMembership.updateOne(
      identity,
      { $set: { role: change.role } },
      { session, runValidators: true },
    );
    if (!result.matchedCount)
      throw new AppError("NOT_FOUND", "Team member not found.", 404);
    return { role: change.role };
  });
}
export async function listPending(
  weddingId: string,
  page: number,
  now = new Date(),
) {
  await ensureTeamStorage();
  const filter = {
    weddingId,
    status: "PENDING" as const,
    expiresAt: { $gt: now },
  };
  const limit = 20;
  const [invitations, total] = await Promise.all([
    TeamInvitation.find(filter)
      .select("email role expiresAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    TeamInvitation.countDocuments(filter),
  ]);
  return {
    data: invitations.map((invite) => ({
      id: String(invite._id),
      email: invite.email,
      role: invite.role as TeamRole,
      status: "PENDING" as const,
      expiresAt: invite.expiresAt.toISOString(),
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
export async function reserveInvitation(
  actor: Actor,
  input: { email: string; role: TeamRole; tokenHash: string },
) {
  const mongoose = await ensureTeamStorage();
  return mongoose.connection.transaction(async (session) => {
    const wedding = await lockAdmin(actor, session);
    const now = new Date();
    const emailNormalized = input.email.toLowerCase();
    const user = await User.findOne({ emailNormalized })
      .session(session)
      .select("_id")
      .lean();
    if (
      user &&
      (await WeddingMembership.exists({
        userId: user._id,
        weddingId: actor.weddingId,
      }).session(session))
    )
      throw new AppError(
        "ALREADY_MEMBER",
        "This email already belongs to a member of this wedding team.",
        409,
      );
    const pending = {
      weddingId: actor.weddingId,
      emailNormalized,
      status: "PENDING" as const,
    };
    await TeamInvitation.updateMany(
      { ...pending, expiresAt: { $lte: now } },
      { $set: { status: "EXPIRED" } },
      { session },
    );
    if (await TeamInvitation.exists(pending).session(session))
      throw new AppError(
        "DUPLICATE_INVITATION",
        "A pending invitation already exists. Revoke it on the Wedding Team page before sending a new one.",
        409,
      );
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const [invitation] = await TeamInvitation.create(
      [{ ...input, ...pending, expiresAt, invitedByUserId: actor.userId }],
      { session },
    );
    return {
      id: String(invitation._id),
      email: input.email,
      role: input.role,
      status: "PENDING" as const,
      expiresAt: expiresAt.toISOString(),
      weddingName: `${wedding.brideName} & ${wedding.groomName}’s wedding`,
    };
  });
}
export async function cancelFailedDelivery(weddingId: string, id: string) {
  const invite = await TeamInvitation.findOneAndUpdate(
    { _id: id, weddingId, status: "PENDING" },
    { $set: { status: "REVOKED" } },
  )
    .select("_id")
    .lean();
  return Boolean(invite);
}
export async function revokeInvitation(actor: Actor, id: string) {
  const mongoose = await ensureTeamStorage();
  await mongoose.connection.transaction(async (session) => {
    await lockAdmin(actor, session);
    const invite = await TeamInvitation.findOne({
      _id: id,
      weddingId: actor.weddingId,
    })
      .session(session)
      .select("status expiresAt")
      .lean();
    if (!invite) throw new AppError("NOT_FOUND", "Invitation not found.", 404);
    if (invite.status === "REVOKED") return;
    ensureReady(inviteState(invite, new Date()));
    await TeamInvitation.updateOne(
      { _id: id, weddingId: actor.weddingId, status: "PENDING" },
      { $set: { status: "REVOKED" } },
      { session },
    );
  });
}
export async function inspectInvitation(hash: string, user: InviteUser | null) {
  await ensureTeamStorage();
  const invite = await TeamInvitation.findOne({ tokenHash: hash })
    .select("weddingId email role status expiresAt")
    .lean();
  if (!invite) return { state: "UNAVAILABLE" as const };
  const wedding = await Wedding.findOne({
    _id: invite.weddingId,
    deletedAt: null,
  })
    .select("brideName groomName weddingDate")
    .lean();
  if (!wedding) return { state: "UNAVAILABLE" as const };
  const state = inviteState(invite, new Date());
  if (
    user &&
    user.email.toLowerCase() === invite.email.toLowerCase() &&
    (state === "READY" || state === "USED")
  ) {
    const membership = await WeddingMembership.findOne({ userId: user.id })
      .select("weddingId")
      .lean();
    if (membership && String(membership.weddingId) === String(invite.weddingId))
      return { state: "MEMBER" as const };
    if (membership && state === "READY")
      return { state: "OTHER_WEDDING" as const };
  }
  if (state !== "READY") return { state };
  return {
    state: (user && user.email.toLowerCase() !== invite.email.toLowerCase()
      ? "EMAIL_MISMATCH"
      : "READY") as InviteState,
    invitation: {
      email: invite.email,
      role: invite.role as TeamRole,
      expiresAt: invite.expiresAt.toISOString(),
      wedding: {
        brideName: wedding.brideName,
        groomName: wedding.groomName,
        weddingDate: wedding.weddingDate,
      },
    },
  };
}
export async function joinInvitation(hash: string, user: InviteUser) {
  const mongoose = await ensureTeamStorage();
  try {
    return await mongoose.connection.transaction(async (session) => {
      const invite = await TeamInvitation.findOne({ tokenHash: hash })
        .session(session)
        .lean();
      if (!invite || !(await activeWedding(String(invite.weddingId), session)))
        throw unavailable();
      const weddingId = String(invite.weddingId);
      const state = inviteState(invite, new Date());
      if (state !== "READY" && state !== "USED") ensureReady(state);
      if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
        ensureReady(state);
        throw new AppError(
          "INVITATION_EMAIL_MISMATCH",
          "Sign in with the email address that received this invitation.",
          403,
        );
      }
      const membership = await WeddingMembership.findOne({ userId: user.id })
        .session(session)
        .lean();
      if (membership && String(membership.weddingId) === weddingId)
        return { weddingId, role: membership.role };
      ensureReady(state);
      if (membership)
        throw new AppError(
          "ALREADY_HAS_WEDDING",
          "This account already belongs to another wedding.",
          409,
        );
      const acceptedAt = new Date();
      const claimed = await TeamInvitation.updateOne(
        { _id: invite._id, status: "PENDING", expiresAt: { $gt: acceptedAt } },
        { $set: { status: "ACCEPTED", acceptedAt, acceptedByUserId: user.id } },
        { session },
      );
      if (!claimed.modifiedCount) ensureReady("EXPIRED");
      await WeddingMembership.create(
        [{ userId: user.id, weddingId, role: invite.role }],
        { session },
      );
      return { weddingId, role: invite.role };
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    )
      throw new AppError(
        "ALREADY_HAS_WEDDING",
        "This account joined or created a wedding. Reload to continue.",
        409,
      );
    throw error;
  }
}
