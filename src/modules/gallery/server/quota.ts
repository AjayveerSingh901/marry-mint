import "server-only";
import { Types, type ClientSession } from "mongoose";
import { AppError } from "@/server/http/errors";
import { maxWeddingBytes } from "../contracts";
import { Photo } from "./model";

// Publication and reservation both run under the wedding write lock.
// A pending PUT only holds space for its signed lifetime. Late confirmations
// must reacquire capacity before they can publish.
export function usageQuery(weddingId: string, now: Date) {
  return Photo.aggregate<{ bytes: number; reserved: number }>([
    {
      $match: {
        weddingId: new Types.ObjectId(weddingId),
        $or: [
          { status: { $in: ["READY", "DELETING"] } },
          { status: "PENDING", expiresAt: { $gt: now } },
        ],
      },
    },
    {
      $group: {
        _id: null,
        bytes: { $sum: "$sizeBytes" },
        reserved: {
          $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, "$sizeBytes", 0] },
        },
      },
    },
  ]);
}
export async function galleryUsage(
  weddingId: string,
  now = new Date(),
  session?: ClientSession,
) {
  const query = usageQuery(weddingId, now);
  const [usage] = await (session ? query.session(session) : query);
  const bytes = usage?.bytes ?? 0;
  return {
    bytes,
    reserved: usage?.reserved ?? 0,
    available: Math.max(0, maxWeddingBytes - bytes),
  };
}
export async function requireCapacity(
  weddingId: string,
  size: number,
  session: ClientSession,
  now: Date,
) {
  const usage = await galleryUsage(weddingId, now, session);
  if (size > usage.available)
    throw new AppError(
      "GALLERY_FULL",
      "This upload would exceed the 1 GB wedding gallery limit. Delete photos or wait for pending uploads to expire.",
      409,
    );
}
