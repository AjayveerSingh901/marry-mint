import "server-only";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { AppError } from "@/server/http/errors";
import type {
  WeddingDetails,
  WeddingInput,
  WeddingUpdateInput,
} from "../contracts";
import { Wedding, WeddingMembership } from "./models";
import { ensureWeddingStorage } from "./storage";

export async function findWeddingForUser(
  userId: string,
): Promise<WeddingDetails | null> {
  await ensureWeddingStorage();
  const membership = await WeddingMembership.findOne({ userId }).lean();
  if (!membership) return null;
  const wedding = await Wedding.findOne({
    _id: membership.weddingId,
    deletedAt: null,
  })
    .select(
      "_id brideName groomName title description weddingDate weddingTime timeZone location website.slug",
    )
    .lean();
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  return {
    id: String(wedding._id),
    brideName: wedding.brideName,
    groomName: wedding.groomName,
    title: wedding.title ?? undefined,
    description: wedding.description ?? undefined,
    weddingDate: wedding.weddingDate,
    weddingTime: wedding.weddingTime ?? undefined,
    timeZone: wedding.timeZone,
    location: { formattedAddress: wedding.location?.formattedAddress ?? "" },
    website: { slug: wedding.website?.slug ?? "" },
    role: membership.role,
  };
}

export async function updateWeddingForUser(
  userId: string,
  input: WeddingUpdateInput,
) {
  await ensureWeddingStorage();
  const membership = await WeddingMembership.findOne({
    userId,
    role: { $in: ["ADMIN", "MANAGER"] },
  }).lean();
  if (!membership) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  const { expectedWeddingId, location, ...details } = input;
  if (String(membership.weddingId) !== expectedWeddingId)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding has changed. Reopen the edit page before saving.",
      409,
    );
  const changes = {
    ...details,
    ...(location
      ? { "location.formattedAddress": location.formattedAddress }
      : {}),
  };
  const wedding = await Wedding.findOneAndUpdate(
    { _id: membership.weddingId, deletedAt: null },
    { $set: changes },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id")
    .lean();
  if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  return { id: String(wedding._id) };
}

export async function deleteWeddingForUser(
  userId: string,
  expectedWeddingId: string,
) {
  const mongoose = await ensureWeddingStorage();
  return mongoose.connection.transaction(async (session) => {
    const membership = await WeddingMembership.findOne({ userId })
      .session(session)
      .lean();
    if (!membership) return { deleted: true };
    if (String(membership.weddingId) !== expectedWeddingId)
      throw new AppError(
        "WEDDING_CHANGED",
        "Your wedding has changed. Refresh before deleting.",
        409,
      );
    if (membership.role !== "ADMIN")
      throw new AppError(
        "FORBIDDEN",
        "Only an admin can delete the wedding.",
        403,
      );
    const wedding = await Wedding.findOneAndUpdate(
      { _id: membership.weddingId, deletedAt: null },
      {
        $set: {
          deletedAt: new Date(),
          "website.isPublished": false,
          "gallery.isEnabled": false,
          "gallery.guestUploadsEnabled": false,
        },
      },
      { session, returnDocument: "after" },
    )
      .select("_id")
      .lean();
    if (!wedding) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
    await WeddingMembership.deleteMany(
      { weddingId: membership.weddingId },
      { session },
    );
    return { deleted: true };
  });
}

function duplicateKey(error: unknown, key: string) {
  return (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000 &&
    "keyPattern" in error &&
    error.keyPattern &&
    typeof error.keyPattern === "object" &&
    key in error.keyPattern
  );
}

export async function persistWedding(userId: string, input: WeddingInput) {
  const mongoose = await ensureWeddingStorage();
  const id = new Types.ObjectId();
  const names =
    `${input.brideName}-${input.groomName}`
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 100) || "wedding";
  const baseSlug = `${names}-${input.weddingDate.split("-").reverse().join("")}`;
  const galleryToken = randomBytes(32).toString("base64url");
  async function save(slug: string) {
    return mongoose.connection.transaction(async (session) => {
      await Wedding.create(
        [
          {
            _id: id,
            ...input,
            createdByUserId: userId,
            website: { slug, theme: "CLASSIC", isPublished: false },
            gallery: {
              token: galleryToken,
              isEnabled: false,
              guestUploadsEnabled: false,
            },
          },
        ],
        { session },
      );
      await WeddingMembership.create(
        [{ userId, weddingId: id, role: "ADMIN" }],
        { session },
      );
      return {
        id: String(id),
        brideName: input.brideName,
        groomName: input.groomName,
        weddingDate: input.weddingDate,
        website: { slug },
      };
    });
  }
  try {
    try {
      return await save(baseSlug);
    } catch (error) {
      if (!duplicateKey(error, "website.slug")) throw error;
      return await save(`${baseSlug}-${id.toHexString()}`);
    }
  } catch (error) {
    if (duplicateKey(error, "userId"))
      throw new AppError(
        "ALREADY_HAS_WEDDING",
        "You already belong to a wedding.",
        409,
      );
    throw error;
  }
}
