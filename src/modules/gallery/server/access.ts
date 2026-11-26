import "server-only";
import type { ClientSession } from "mongoose";
import { Wedding } from "@/modules/weddings/server/models";
import {
  lockPlanningWedding,
  type PlanningActor,
} from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import { galleryTokenSchema } from "../contracts";
import { ensureGalleryStorage } from "./storage";

export type GalleryActor =
  | ({ kind: "MEMBER" } & PlanningActor)
  | { kind: "GUEST"; weddingId: string; token: string };

const openGallery = {
  deletedAt: null,
  "gallery.isEnabled": true,
  "gallery.guestUploadsEnabled": true,
};

export function galleryClosed() {
  return new AppError(
    "NOT_FOUND",
    "This guest upload link is closed or unavailable.",
    404,
  );
}

export async function getGuestGallery(token: string) {
  if (!galleryTokenSchema.safeParse(token).success) throw galleryClosed();
  await ensureGalleryStorage();
  const wedding = await Wedding.findOne({
    deletedAt: null,
    "gallery.isEnabled": true,
    "gallery.token": token,
    $or: [
      { "gallery.guestUploadsEnabled": true },
      { "gallery.guestViewingEnabled": true },
    ],
  })
    .select(
      "title brideName groomName gallery.guestUploadsEnabled gallery.guestViewingEnabled gallery.guestDownloadsEnabled",
    )
    .lean();
  if (!wedding) throw galleryClosed();
  return {
    id: String(wedding._id),
    name: wedding.title || [wedding.brideName, wedding.groomName].join(" & "),
    uploads: Boolean(wedding.gallery?.guestUploadsEnabled),
    viewing: Boolean(wedding.gallery?.guestViewingEnabled),
    downloads: Boolean(
      wedding.gallery?.guestViewingEnabled &&
      wedding.gallery.guestDownloadsEnabled,
    ),
  };
}

export async function getGuestUploadWedding(token: string) {
  if (!galleryTokenSchema.safeParse(token).success) throw galleryClosed();
  await ensureGalleryStorage();
  const wedding = await Wedding.findOne({
    ...openGallery,
    "gallery.token": token,
  })
    .select("title brideName groomName")
    .lean();
  if (!wedding) throw galleryClosed();
  return {
    id: String(wedding._id),
    name: wedding.title || `${wedding.brideName} & ${wedding.groomName}`,
  };
}

export async function getGalleryActor(access: {
  session?: string;
  token?: string;
}): Promise<GalleryActor> {
  if (access.token !== undefined) {
    const wedding = await getGuestUploadWedding(access.token);
    return { kind: "GUEST", weddingId: wedding.id, token: access.token };
  }
  const workspace = await getPlanningWorkspace(access.session);
  return {
    kind: "MEMBER",
    weddingId: workspace.wedding.id,
    userId: workspace.user.id,
  };
}

export async function lockGallery(actor: GalleryActor, session: ClientSession) {
  if (actor.kind === "MEMBER") return lockPlanningWedding(actor, session);
  const wedding = await Wedding.findOneAndUpdate(
    { _id: actor.weddingId, ...openGallery, "gallery.token": actor.token },
    { $inc: { __v: 1 } },
    { session },
  )
    .select("_id")
    .lean();
  if (!wedding) throw galleryClosed();
  return null;
}
