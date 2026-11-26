import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { Wedding } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import { photoId } from "../contracts";
import {
  createDriveFolder,
  driveAccess,
  driveConsentUrl,
  driveUnavailable,
  exchangeDriveCode,
  openDriveValue,
  requireDriveFolder,
  sealDriveValue,
} from "./drive";
import { ensureGalleryStorage } from "./storage";

const oauthState = z.object({
  state: z.string(),
  verifier: z.string(),
  weddingId: photoId,
  sessionHash: z.string(),
  expires: z.number(),
});
const digest = (value: string) =>
  createHash("sha256").update(value).digest("base64url");
export const driveCookie = "mmm_drive_oauth";
const lifetime = 600;

export async function getGalleryCreator(
  session: string | undefined,
  expectedWeddingId: unknown,
) {
  const workspace = await getPlanningWorkspace(session);
  if (workspace.wedding.role !== "ADMIN" || !workspace.wedding.isCreator)
    throw new AppError(
      "FORBIDDEN",
      "Only the wedding creator can manage guest access and Google Drive.",
      403,
    );
  const expected = photoId.safeParse(expectedWeddingId);
  if (!expected.success || expected.data !== workspace.wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reload the gallery and try again.",
      409,
    );
  return workspace;
}

export async function readDriveConnection(weddingId: string) {
  const record = await Wedding.findOne({ _id: weddingId, deletedAt: null })
    .select(
      "gallery.drive.folderId gallery.drive.stagingFolderId gallery.drive.subject gallery.drive.connected +gallery.drive.refresh",
    )
    .lean();
  return record?.gallery?.drive;
}

export async function connectedDrive(weddingId: string) {
  const drive = await readDriveConnection(weddingId);
  if (
    !drive?.connected ||
    !drive.refresh ||
    !drive.folderId ||
    !drive.stagingFolderId
  )
    throw driveUnavailable();
  return {
    access: await driveAccess(drive.refresh, weddingId),
    folder: drive.folderId,
    staging: drive.stagingFolderId,
  };
}

export async function startDriveConnection(
  session: string | undefined,
  weddingId: string | null,
) {
  const { wedding } = await getGalleryCreator(session, weddingId);
  if (!session) throw driveUnavailable();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const value = sealDriveValue(
    JSON.stringify({
      state,
      verifier,
      weddingId: wedding.id,
      sessionHash: digest(session),
      expires: Date.now() + lifetime * 1000,
    }),
    "drive-oauth",
  );
  return { url: driveConsentUrl(state, digest(verifier)), value, lifetime };
}

export async function finishDriveConnection(
  session: string | undefined,
  cookie: string | undefined,
  params: URLSearchParams,
) {
  const code = params.get("code");
  if (!session || !cookie || !code || code.length > 2048)
    throw driveUnavailable();
  const attempt = oauthState.safeParse(
    JSON.parse(openDriveValue(cookie, "drive-oauth")),
  );
  if (
    !attempt.success ||
    attempt.data.state !== params.get("state") ||
    attempt.data.sessionHash !== digest(session) ||
    attempt.data.expires < Date.now()
  )
    throw driveUnavailable();
  const { wedding, user } = await getGalleryCreator(
    session,
    attempt.data.weddingId,
  );
  const previous = await readDriveConnection(wedding.id);
  const { access, refresh, subject } = await exchangeDriveCode(
    code,
    attempt.data.verifier,
  );
  if (previous?.subject && previous.subject !== subject)
    throw new AppError(
      "DRIVE_ACCOUNT_CHANGED",
      "Reconnect the Google account already linked to this wedding.",
      409,
    );
  const folder =
    previous?.folderId ??
    (await createDriveFolder(access, "Marry Mint Wedding Gallery"));
  await requireDriveFolder(access, folder);
  const staging =
    previous?.stagingFolderId ??
    (await createDriveFolder(access, "Pending uploads", folder));
  await requireDriveFolder(access, staging, folder);
  const mongoose = await ensureGalleryStorage();
  await mongoose.connection.transaction(async (transaction) => {
    await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      transaction,
    );
    const updated = await Wedding.updateOne(
      {
        _id: wedding.id,
        "gallery.drive.folderId": previous?.folderId ?? null,
        "gallery.drive.refresh": previous?.refresh ?? null,
      },
      {
        $set: {
          "gallery.drive.folderId": folder,
          "gallery.drive.stagingFolderId": staging,
          "gallery.drive.subject": subject,
          "gallery.drive.connected": true,
          "gallery.drive.refresh": sealDriveValue(
            refresh,
            `drive-refresh:${wedding.id}`,
          ),
        },
      },
      { session: transaction },
    );
    if (updated.matchedCount !== 1) throw driveUnavailable();
  });
}

export async function disconnectDrive(
  session: string | undefined,
  input: unknown,
) {
  const parsed = z
    .strictObject({ expectedWeddingId: photoId })
    .safeParse(input);
  if (!parsed.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Reload the gallery and try again.",
      400,
    );
  const { user, wedding } = await getGalleryCreator(
    session,
    parsed.data.expectedWeddingId,
  );
  const mongoose = await ensureGalleryStorage();
  await mongoose.connection.transaction(async (transaction) => {
    await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      transaction,
    );
    await Wedding.updateOne(
      { _id: wedding.id, "gallery.drive.folderId": { $type: "string" } },
      {
        $set: { "gallery.drive.connected": false },
        $unset: { "gallery.drive.refresh": 1 },
      },
      { session: transaction },
    );
  });
  return { success: true };
}
