import "server-only";
import type { ClientSession } from "mongoose";
import { AppError } from "@/server/http/errors";
import { Wedding, WeddingMembership } from "./models";

export type PlanningActor = { userId: string; weddingId: string };

export async function lockPlanningWedding(
  actor: PlanningActor,
  session: ClientSession,
) {
  const member = await WeddingMembership.findOne({
    userId: actor.userId,
    weddingId: actor.weddingId,
    role: { $in: ["ADMIN", "MANAGER"] },
  })
    .session(session)
    .select("_id")
    .lean();
  if (!member) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  // Reference changes and archival write to the same parent in their transactions.
  const wedding = await Wedding.findOneAndUpdate(
    { _id: actor.weddingId, deletedAt: null },
    { $inc: { __v: 1 } },
    { session },
  )
    .select("_id")
    .lean();
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  return member._id;
}
