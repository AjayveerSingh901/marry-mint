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
  moderationInput,
  photoId,
  photoInput,
  teamPhotoInput,
  type ConfirmPhotoInput,
  type GalleryQuery,
} from "../contracts";
import {
  getGalleryActor,
  getGuestGallery,
  lockGallery,
  type GalleryActor,
} from "./access";
import { Photo } from "./model";
import { ensureGalleryStorage } from "./storage";
import { connectedDrive, readDriveConnection } from "./drive-connection";
import {
  driveConfigured,
  driveMedia,
  driveUnavailable,
  publishDrivePhoto,
  startDriveUpload,
  trashDrivePhoto,
  verifyDriveUpload,
} from "./drive";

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

export async function guestGalleryView(token: string, query: unknown = {}) {
  const wedding = await getGuestGallery(token);
  const filters = parse(galleryQuery, query);
  const drive = await readDriveConnection(wedding.id);
  const photos = wedding.viewing
    ? await listGalleryPhotos(
        wedding.id,
        { ...filters, moderation: "APPROVED" },
        token,
      )
    : null;
  return {
    ...wedding,
    events: await galleryEvents(wedding.id),
    storageReady: drive?.folderId
      ? driveConfigured && Boolean(drive.connected)
      : photoStorageReady,
    photos: photos && {
      ...photos,
      data: photos.data.map(({ id, eventId, url }) => ({ id, eventId, url })),
    },
    filters,
  };
}

async function readSettings(weddingId: string, isCreator: boolean) {
  const record = await Wedding.findOne({ _id: weddingId, deletedAt: null })
    .select(
      "gallery.isEnabled gallery.guestUploadsEnabled gallery.guestViewingEnabled gallery.guestDownloadsEnabled gallery.drive.connected gallery.drive.folderId +gallery.token",
    )
    .lean();
  if (!record) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
  const guestUploadsEnabled = Boolean(
    record.gallery?.isEnabled && record.gallery.guestUploadsEnabled,
  );
  const guestViewingEnabled = Boolean(
    record.gallery?.isEnabled && record.gallery.guestViewingEnabled,
  );
  const drive = record.gallery?.drive;
  return {
    guestUploadsEnabled,
    guestViewingEnabled,
    guestDownloadsEnabled:
      guestViewingEnabled && Boolean(record.gallery?.guestDownloadsEnabled),
    guestUploadUrl:
      isCreator &&
      (guestUploadsEnabled || guestViewingEnabled) &&
      record.gallery?.token
        ? new URL(`/gallery/${record.gallery.token}`, env.appUrl).toString()
        : null,
    storageReady: drive?.folderId
      ? driveConfigured && Boolean(drive.connected)
      : photoStorageReady,
    driveStatus:
      drive?.connected && driveConfigured
        ? ("connected" as const)
        : drive?.folderId
          ? ("reconnect" as const)
          : ("disconnected" as const),
    driveConfigured,
  };
}

export async function gallerySettings(token?: string) {
  const { wedding } = await getPlanningWorkspace(token);
  return readSettings(
    wedding.id,
    wedding.isCreator && wedding.role === "ADMIN",
  );
}

export async function changeGallerySettings(
  token: string | undefined,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const {
    expectedWeddingId,
    guestUploadsEnabled,
    guestViewingEnabled,
    guestDownloadsEnabled,
  } = parse(gallerySettingsInput, input);
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reload the gallery before changing guest uploads.",
      409,
    );
  if (wedding.role !== "ADMIN" || !wedding.isCreator)
    throw new AppError(
      "FORBIDDEN",
      "Only the wedding creator can change guest gallery access.",
      403,
    );
  const mongoose = await ensureGalleryStorage();
  await mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      session,
    );
    const current = await Wedding.findOne({ _id: wedding.id, deletedAt: null })
      .session(session)
      .select(
        "gallery.guestUploadsEnabled gallery.guestViewingEnabled gallery.guestDownloadsEnabled gallery.drive.connected gallery.drive.folderId",
      )
      .lean();
    if (!current) throw new AppError("NOT_FOUND", "Wedding not found.", 404);
    const gallery = current.gallery;
    const uploads =
      guestUploadsEnabled ?? Boolean(gallery?.guestUploadsEnabled);
    const viewing =
      guestViewingEnabled ?? Boolean(gallery?.guestViewingEnabled);
    if (guestDownloadsEnabled && !viewing)
      throw new AppError(
        "VALIDATION_ERROR",
        "Enable guest viewing before allowing downloads.",
        400,
      );
    const downloads =
      viewing &&
      (guestDownloadsEnabled ?? Boolean(gallery?.guestDownloadsEnabled));
    if (guestUploadsEnabled === true) {
      if (
        gallery?.drive?.folderId &&
        (!driveConfigured || !gallery.drive.connected)
      )
        throw driveUnavailable();
      if (!gallery?.drive?.folderId && !photoStorageReady)
        throw storageUnavailable();
    }
    await Wedding.updateOne(
      { _id: wedding.id },
      {
        $set: {
          "gallery.isEnabled": uploads || viewing,
          "gallery.guestUploadsEnabled": uploads,
          "gallery.guestViewingEnabled": viewing,
          "gallery.guestDownloadsEnabled": downloads,
        },
      },
      { session },
    );
  });
  return readSettings(wedding.id, true);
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
  const drive = await readDriveConnection(actor.weddingId);
  if (drive?.folderId && (!driveConfigured || !drive.connected))
    throw driveUnavailable();
  if (!drive?.folderId && !photoStorageReady) throw storageUnavailable();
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
  const driveUpload = drive?.folderId
    ? await connectedDrive(actor.weddingId).then(({ access, staging }) =>
        startDriveUpload(access, staging, info),
      )
    : null;
  await mongoose.connection.transaction(async (session) => {
    const member = await lockGallery(actor, session);
    const expectedDrive = driveUpload
      ? {
          "gallery.drive.folderId": drive?.folderId,
          "gallery.drive.connected": true,
        }
      : { "gallery.drive.folderId": null };
    if (
      !(await Wedding.exists({
        _id: actor.weddingId,
        ...expectedDrive,
      }).session(session))
    )
      throw driveUnavailable();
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
          driveFileId: driveUpload?.id ?? null,
          status: "PENDING",
          expiresAt,
        },
      ],
      { session },
    );
  });
  return {
    uploadUrl: driveUpload?.url ?? (await signPhotoUpload(objectKey, info)),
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
  const current = await Photo.findOne(match)
    .select("status expiresAt driveFileId")
    .lean();
  if (!current || current.status === "DELETED") throw missingPhoto();
  if (current.status === "READY") return { id: String(current._id) };
  if (Date.now() > current.expiresAt.getTime() + retryWindowMs)
    throw new AppError(
      "UPLOAD_EXPIRED",
      "This upload expired. Select the photo and upload it again.",
      409,
    );
  const drive = current.driveFileId
    ? await connectedDrive(actor.weddingId)
    : null;
  const finalKey = current.driveFileId
    ? `drive/${current.driveFileId}`
    : `weddings/${actor.weddingId}/photos/${randomUUID()}`;
  try {
    if (drive && current.driveFileId) {
      const { published } = await verifyDriveUpload(
        drive.access,
        current.driveFileId,
        drive.staging,
        drive.folder,
        info,
      );
      if (!published)
        await publishDrivePhoto(
          drive.access,
          current.driveFileId,
          drive.staging,
          drive.folder,
        );
    } else await verifyAndCopyPhoto(info.objectKey, finalKey, info);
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
      if (
        drive &&
        !(await Wedding.exists({
          _id: actor.weddingId,
          "gallery.drive.folderId": drive.folder,
          "gallery.drive.connected": true,
        }).session(session))
      )
        throw driveUnavailable();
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
    if (!drive) {
      if (result.objectKey !== finalKey) await cleanObject(finalKey);
      await cleanObject(info.objectKey);
    }
    return { id: String(result._id) };
  } catch (error) {
    // A known rejection never publishes this copy. An ambiguous commit may have done so.
    if (!drive && error instanceof AppError) await cleanObject(finalKey);
    throw error;
  }
}

const cursorSchema = z.object({
  id: photoId,
  time: z.iso.datetime(),
  event: z.string(),
  moderation: z.string().optional(),
});

function cursorFor(query: GalleryQuery) {
  if (!query.cursor) return null;
  try {
    const cursor = cursorSchema.parse(
      JSON.parse(Buffer.from(query.cursor, "base64url").toString("utf8")),
    );
    if (
      cursor.event === (query.eventId ?? "") &&
      (cursor.moderation ?? "") === (query.moderation ?? "")
    )
      return cursor;
  } catch {
    // The same response covers a malformed cursor and a changed filter.
  }
  throw new AppError(
    "VALIDATION_ERROR",
    "Reload the gallery to continue.",
    400,
  );
}

const pendingModeration = { $in: ["PENDING" as const, null] };

export async function countPendingGuestPhotos(weddingId: string) {
  await ensureGalleryStorage();
  return Photo.countDocuments({
    weddingId,
    uploaderType: "GUEST",
    status: "READY",
    moderation: pendingModeration,
  });
}

async function listGalleryPhotos(
  weddingId: string,
  filters: GalleryQuery,
  guestToken?: string,
) {
  const cursor = cursorFor(filters);
  const params = {
    weddingId,
    status: "READY" as const,
    ...(filters.moderation === "PENDING"
      ? { moderation: pendingModeration }
      : filters.moderation
        ? { moderation: filters.moderation }
        : {}),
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
            moderation: filters.moderation ?? "",
          }),
        ).toString("base64url")
      : null;
  const data = await Promise.all(
    page.map(async (row) => ({
      id: String(row._id),
      eventId: row.eventId ? String(row.eventId) : null,
      originalFilename: row.originalFilename,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      uploaderType: row.uploaderType,
      createdAt: row.createdAt.toISOString(),
      moderation: row.moderation ?? ("PENDING" as const),
      url: guestToken
        ? `/api/public/galleries/${guestToken}/media/${String(row._id)}`
        : row.driveFileId
          ? `/api/photos/${String(row._id)}/media`
          : photoStorageReady
            ? await signPhotoRead(row.objectKey)
            : null,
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
    readSettings(
      weddingId,
      workspace.wedding.isCreator && workspace.wedding.role === "ADMIN",
    ),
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
  if (photo.driveFileId)
    return { url: `/api/photos/${String(photo._id)}/media?download=1` };
  return { url: await signPhotoRead(photo.objectKey, photo.originalFilename) };
}

export async function removeTeamPhoto(token: string | undefined, id: string) {
  const photo = await findTeamPhoto(token, id, true);
  if (photo.status === "READY") {
    if (photo.driveFileId) {
      const { access } = await connectedDrive(String(photo.weddingId));
      await trashDrivePhoto(access, photo.driveFileId);
    } else await deletePhotoObject(photo.objectKey);
    await Photo.updateOne(
      { _id: photo._id, weddingId: photo.weddingId, status: "READY" },
      { $set: { status: "DELETED" } },
    );
  }
  return { success: true };
}

export async function moderatePhoto(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedWeddingId, decision } = parse(moderationInput, input);
  if (wedding.role !== "ADMIN")
    throw new AppError(
      "FORBIDDEN",
      "Only wedding Admins can review photos.",
      403,
    );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reload the gallery to review photos.",
      409,
    );
  const parsedId = photoId.safeParse(id);
  if (!parsedId.success) throw missingPhoto();
  const mongoose = await ensureGalleryStorage();
  await mongoose.connection.transaction(async (session) => {
    const member = await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      session,
    );
    if (
      !(await WeddingMembership.exists({
        _id: member,
        weddingId: wedding.id,
        role: "ADMIN",
      }).session(session))
    )
      throw new AppError(
        "FORBIDDEN",
        "Only wedding Admins can review photos.",
        403,
      );
    const updated = await Photo.updateOne(
      { _id: parsedId.data, weddingId: wedding.id, status: "READY" },
      {
        $set: { moderation: decision },
      },
      { session },
    );
    if (!updated.matchedCount) throw missingPhoto();
  });
  return { moderation: decision };
}

type MediaPhoto = Awaited<ReturnType<typeof findTeamPhoto>>;

async function photoMedia(photo: MediaPhoto, download: boolean) {
  const { mimeType, originalFilename, driveFileId, objectKey } = photo;
  const upstream = driveFileId
    ? await connectedDrive(String(photo.weddingId)).then(({ access }) =>
        driveMedia(access, driveFileId),
      )
    : await fetch(await signPhotoRead(objectKey), {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
  if (!upstream.ok || !upstream.body) throw missingPhoto();
  const name = encodeURIComponent(originalFilename).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16)}`,
  );
  return new Response(upstream.body, {
    headers: {
      "Content-Type": mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
      ...(download && {
        "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
      }),
    },
  });
}

export async function teamPhotoMedia(
  session: string | undefined,
  id: string,
  download: boolean,
) {
  return photoMedia(await findTeamPhoto(session, id), download);
}

export async function guestPhotoMedia(
  token: string,
  id: string,
  download: boolean,
) {
  const gallery = await getGuestGallery(token);
  const parsedId = photoId.safeParse(id);
  if (!gallery.viewing || (download && !gallery.downloads) || !parsedId.success)
    throw missingPhoto();
  const photo = await Photo.findOne({
    _id: parsedId.data,
    weddingId: gallery.id,
    status: "READY",
    moderation: "APPROVED",
  }).lean();
  if (!photo) throw missingPhoto();
  return photoMedia(photo, download);
}
