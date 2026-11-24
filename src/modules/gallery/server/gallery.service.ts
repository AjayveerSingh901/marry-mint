import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { limitPhotoIssuance } from "@/modules/auth/server/rate-limit";
import { Event } from "@/modules/events/server/model";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import {
  deletePhotoObject,
  photoStorageReady,
  signPhotoRead,
  signPhotoUpload,
  storageUnavailable,
  uploadUrlSeconds,
  verifyAndCopyPhoto,
} from "@/server/storage/r2";
import {
  confirmPhotoInput,
  galleryQuery,
  gallerySettingsInput,
  photoId,
  photoInput,
  teamPhotoInput,
  type ConfirmPhotoInput,
  type GalleryQuery,
} from "../contracts";
import {
  getGalleryActor,
  getGuestUploadWedding,
  lockGallery,
  type GalleryActor,
} from "./access";
import { Photo } from "./model";
import { ensureGalleryStorage } from "./storage";

const retryWindowMs = 24 * 60 * 60_000;
const maxWeddingPhotos = 300;

function parse<T>(schema: z.ZodType<T>, input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Check the photo details or gallery filter and try again.",
      400,
    );
  return result.data;
}

function missingPhoto() {
  return new AppError("NOT_FOUND", "Photo not found.", 404);
}

async function galleryEvents(weddingId: string, includeArchived = false) {
  const events = await Event.find({
    weddingId,
    ...(!includeArchived && { archivedAt: null }),
  })
    .select("name archivedAt")
    .sort({ startsAt: 1, _id: 1 })
    .lean();
  return events.map((event) => ({
    id: String(event._id),
    name: event.name,
    archived: Boolean(event.archivedAt),
  }));
}

export async function guestGalleryView(token: string) {
  const wedding = await getGuestUploadWedding(token);
  return {
    name: wedding.name,
    events: await galleryEvents(wedding.id),
    storageReady: photoStorageReady,
  };
}

async function readSettings(weddingId: string) {
  const record = await Wedding.findOne({ _id: weddingId, deletedAt: null })
    .select("gallery.isEnabled gallery.guestUploadsEnabled +gallery.token")
    .lean();
  if (!record) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  const guestUploadsEnabled = Boolean(
    record.gallery?.isEnabled && record.gallery.guestUploadsEnabled,
  );
  return {
    guestUploadsEnabled,
    guestUploadUrl:
      guestUploadsEnabled && record.gallery?.token
        ? new URL(`/gallery/${record.gallery.token}`, env.appUrl).toString()
        : null,
    storageReady: photoStorageReady,
  };
}

export async function gallerySettings(token?: string) {
  const { wedding } = await getPlanningWorkspace(token);
  return readSettings(wedding.id);
}

export async function changeGallerySettings(
  token: string | undefined,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedWeddingId, guestUploadsEnabled } = parse(
    gallerySettingsInput,
    input,
  );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reload the gallery before changing guest uploads.",
      409,
    );
  if (guestUploadsEnabled && !photoStorageReady) throw storageUnavailable();
  const mongoose = await ensureGalleryStorage();
  await mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      session,
    );
    await Wedding.updateOne(
      { _id: wedding.id },
      {
        $set: {
          "gallery.isEnabled": guestUploadsEnabled,
          "gallery.guestUploadsEnabled": guestUploadsEnabled,
        },
      },
      { session },
    );
  });
  return readSettings(wedding.id);
}

export async function reservePhoto(
  access: { session?: string; token?: string },
  input: unknown,
) {
  const actor = await getGalleryActor(access);
  const info =
    actor.kind === "MEMBER"
      ? parse(teamPhotoInput, input)
      : parse(photoInput, input);
  if ("expectedWeddingId" in info && info.expectedWeddingId !== actor.weddingId)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reload the gallery before uploading photos.",
      409,
    );
  if (!photoStorageReady) throw storageUnavailable();
  const mongoose = await ensureGalleryStorage();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + uploadUrlSeconds * 1000);
  const objectKey = `staging/${actor.weddingId}/${randomUUID()}`;
  let membershipId: string | undefined;
  if (actor.kind === "MEMBER") {
    const membership = await WeddingMembership.findOne({
      weddingId: actor.weddingId,
      userId: actor.userId,
    })
      .select("_id")
      .lean();
    if (!membership) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
    membershipId = String(membership._id);
  }
  const eventQuery = {
    _id: info.eventId,
    weddingId: actor.weddingId,
    archivedAt: null,
  };
  if (info.eventId && !(await Event.exists(eventQuery)))
    throw new AppError("NOT_FOUND", "Choose an active wedding event.", 404);
  await limitPhotoIssuance(actor.weddingId, membershipId, now);
  await mongoose.connection.transaction(async (session) => {
    const member = await lockGallery(actor, session);
    if (info.eventId && !(await Event.exists(eventQuery).session(session)))
      throw new AppError("NOT_FOUND", "Choose an active wedding event.", 404);
    const reserved = await Photo.countDocuments({
      weddingId: actor.weddingId,
      $or: [
        { status: "READY" },
        {
          status: "PENDING",
          expiresAt: { $gte: new Date(now.getTime() - retryWindowMs) },
        },
      ],
    }).session(session);
    if (reserved >= maxWeddingPhotos)
      throw new AppError(
        "GALLERY_FULL",
        "This wedding has reached its photo limit. Try again later or ask the wedding team.",
        409,
      );
    await Photo.create(
      [
        {
          originalFilename: info.filename,
          mimeType: info.mimeType,
          sizeBytes: info.sizeBytes,
          eventId: info.eventId ?? null,
          weddingId: actor.weddingId,
          uploaderType: actor.kind,
          uploadedByMembershipId: member,
          uploadKey: objectKey,
          objectKey,
          status: "PENDING",
          expiresAt,
        },
      ],
      { session },
    );
  });
  return {
    uploadUrl: await signPhotoUpload(objectKey, info),
    objectKey,
    expiresAt: expiresAt.toISOString(),
  };
}

function uploadMatch(
  actor: GalleryActor,
  info: ConfirmPhotoInput,
  membershipId: string | null,
) {
  return {
    weddingId: actor.weddingId,
    uploaderType: actor.kind,
    uploadedByMembershipId: membershipId,
    uploadKey: info.objectKey,
    originalFilename: info.filename,
    mimeType: info.mimeType,
    sizeBytes: info.sizeBytes,
    eventId: info.eventId ?? null,
  };
}

async function cleanObject(key: string) {
  await deletePhotoObject(key).catch(() => undefined);
}

export async function confirmPhoto(
  access: { session?: string; token?: string },
  input: unknown,
) {
  const actor = await getGalleryActor(access);
  const info = parse(confirmPhotoInput, input);
  const mongoose = await ensureGalleryStorage();
  const member =
    actor.kind === "MEMBER"
      ? await WeddingMembership.findOne({
          weddingId: actor.weddingId,
          userId: actor.userId,
          role: { $in: ["ADMIN", "MANAGER"] },
        })
          .select("_id")
          .lean()
      : null;
  if (actor.kind === "MEMBER" && !member) throw missingPhoto();
  const memberId = member ? String(member._id) : null;
  const match = uploadMatch(actor, info, memberId);
  const current = await Photo.findOne(match).select("status expiresAt").lean();
  if (!current || current.status === "DELETED") throw missingPhoto();
  if (current.status === "READY") return { id: String(current._id) };
  if (Date.now() > current.expiresAt.getTime() + retryWindowMs)
    throw new AppError(
      "UPLOAD_EXPIRED",
      "This upload expired. Select the photo and upload it again.",
      409,
    );
  const finalKey = `weddings/${actor.weddingId}/photos/${randomUUID()}`;
  try {
    await verifyAndCopyPhoto(info.objectKey, finalKey, info);
  } catch (error) {
    // Another confirmation may already have published and removed the staging file.
    const ready = await Photo.findOne({ ...match, status: "READY" })
      .select("_id")
      .lean();
    if (ready) return { id: String(ready._id) };
    throw error;
  }

  try {
    const result = await mongoose.connection.transaction(async (session) => {
      const updatedMember = await lockGallery(actor, session);
      if ((updatedMember ? String(updatedMember) : null) !== memberId)
        throw missingPhoto();
      const row = await Photo.findOneAndUpdate(
        { ...match, status: "PENDING" },
        {
          $set: { status: "READY", objectKey: finalKey },
        },
        { session, returnDocument: "after" },
      )
        .select("_id objectKey")
        .lean();
      return (
        row ??
        (await Photo.findOne({ ...match, status: "READY" })
          .session(session)
          .select("_id objectKey")
          .lean())
      );
    });
    if (!result) throw missingPhoto();
    if (result.objectKey !== finalKey) await cleanObject(finalKey);
    await cleanObject(info.objectKey);
    return { id: String(result._id) };
  } catch (error) {
    // A known rejection never publishes this copy. An ambiguous commit may have done so.
    if (error instanceof AppError) await cleanObject(finalKey);
    throw error;
  }
}

const cursorSchema = z.object({
  id: photoId,
  time: z.iso.datetime(),
  event: z.string(),
});

function cursorFor(query: GalleryQuery) {
  if (!query.cursor) return null;
  try {
    const cursor = cursorSchema.parse(
      JSON.parse(Buffer.from(query.cursor, "base64url").toString("utf8")),
    );
    if (cursor.event === (query.eventId ?? "")) return cursor;
  } catch {
    // The same response covers a malformed cursor and a changed filter.
  }
  throw new AppError(
    "VALIDATION_ERROR",
    "Reload the gallery to continue.",
    400,
  );
}

async function listGalleryPhotos(weddingId: string, filters: GalleryQuery) {
  const cursor = cursorFor(filters);
  const params = {
    weddingId,
    status: "READY" as const,
    ...(filters.eventId && {
      eventId: filters.eventId === "other" ? null : filters.eventId,
    }),
  };
  const [rows, total] = await Promise.all([
    Photo.find({
      ...params,
      ...(cursor && {
        $or: [
          { createdAt: { $lt: new Date(cursor.time) } },
          { createdAt: new Date(cursor.time), _id: { $lt: cursor.id } },
        ],
      }),
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(filters.limit + 1)
      .lean(),
    Photo.countDocuments(params),
  ]);
  const page = rows.slice(0, filters.limit);
  const last = page.at(-1);
  const nextCursor =
    rows.length > filters.limit && last
      ? Buffer.from(
          JSON.stringify({
            id: String(last._id),
            time: last.createdAt.toISOString(),
            event: filters.eventId ?? "",
          }),
        ).toString("base64url")
      : null;
  const data = await Promise.all(
    page.map(async (row) => ({
      id: String(row._id),
      originalFilename: row.originalFilename,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      eventId: row.eventId ? String(row.eventId) : null,
      uploaderType: row.uploaderType,
      createdAt: row.createdAt.toISOString(),
      url: photoStorageReady ? await signPhotoRead(row.objectKey) : null,
    })),
  );
  return { data, total, pagination: { nextCursor } };
}

export async function galleryPhotos(token: string | undefined, query: unknown) {
  const { wedding } = await getPlanningWorkspace(token);
  await ensureGalleryStorage();
  return listGalleryPhotos(wedding.id, parse(galleryQuery, query));
}

export async function teamGalleryView(
  token: string | undefined,
  query: unknown,
) {
  const workspace = await getPlanningWorkspace(token);
  await ensureGalleryStorage();
  const filters = parse(galleryQuery, query);
  const weddingId = workspace.wedding.id;
  const [settings, events, photos] = await Promise.all([
    readSettings(weddingId),
    galleryEvents(weddingId, true),
    listGalleryPhotos(weddingId, filters),
  ]);
  return { ...workspace, settings, events, photos, filters };
}

async function findTeamPhoto(
  token: string | undefined,
  id: string,
  includeDeleted = false,
) {
  const { wedding } = await getPlanningWorkspace(token);
  const parsed = photoId.safeParse(id);
  if (!parsed.success) throw missingPhoto();
  await ensureGalleryStorage();
  const photo = await Photo.findOne({
    _id: parsed.data,
    weddingId: wedding.id,
    status: includeDeleted ? { $in: ["READY", "DELETED"] } : "READY",
  }).lean();
  if (!photo) throw missingPhoto();
  return photo;
}

export async function downloadTeamPhoto(token: string | undefined, id: string) {
  const photo = await findTeamPhoto(token, id);
  return { url: await signPhotoRead(photo.objectKey, photo.originalFilename) };
}

export async function removeTeamPhoto(token: string | undefined, id: string) {
  const photo = await findTeamPhoto(token, id, true);
  if (photo.status === "READY") {
    await deletePhotoObject(photo.objectKey);
    await Photo.updateOne(
      { _id: photo._id, weddingId: photo.weddingId, status: "READY" },
      { $set: { status: "DELETED" } },
    );
  }
  return { success: true };
}
