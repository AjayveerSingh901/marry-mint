import "server-only";
import { randomBytes } from "node:crypto";
import { Wedding } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { ensureWeddingStorage } from "@/modules/weddings/server/storage";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import {
  livestreamToken,
  livestreamUpdate,
  type LivestreamSettings,
  youtubeVideoId,
} from "../contracts";

type StoredStream = {
  youtubeUrl?: string | null;
  isEnabled?: boolean;
  token?: string | null;
};

const streamFields =
  "livestream.youtubeUrl livestream.isEnabled +livestream.token";

function settings(stream?: StoredStream | null): LivestreamSettings {
  const id = stream?.youtubeUrl ? youtubeVideoId(stream.youtubeUrl) : null;
  const isEnabled = Boolean(id && stream?.isEnabled && stream.token);
  return {
    youtubeUrl: id ? `https://www.youtube.com/watch?v=${id}` : null,
    isEnabled,
    guestUrl: isEnabled
      ? new URL(`/live/${stream?.token}`, env.appUrl).href
      : null,
  };
}

function missingWedding() {
  return new AppError("NOT_FOUND", "Wedding not found.", 404);
}

export async function getLivestreamWorkspace(token: string | undefined) {
  const workspace = await getPlanningWorkspace(token);
  const record = await Wedding.findOne({
    _id: workspace.wedding.id,
    deletedAt: null,
  })
    .select(streamFields)
    .lean();
  if (!record) throw missingWedding();
  return { ...workspace, settings: settings(record.livestream) };
}

export async function updateLivestream(
  token: string | undefined,
  body: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const input = livestreamUpdate.safeParse(body);
  if (!input.success) {
    throw new AppError("VALIDATION_ERROR", input.error.issues[0].message, 400);
  }
  const { expectedWeddingId, youtubeUrl, isEnabled } = input.data;
  if (expectedWeddingId !== wedding.id) {
    throw new AppError(
      "CONFLICT",
      "This wedding has changed. Reload the page and try again.",
      409,
    );
  }

  const mongoose = await ensureWeddingStorage();
  return mongoose.connection.transaction(async (session) => {
    await lockPlanningWedding(
      { userId: user.id, weddingId: wedding.id },
      session,
    );
    const filter = { _id: wedding.id, deletedAt: null };
    const record = await Wedding.findOne(filter)
      .session(session)
      .select(streamFields)
      .lean();
    if (!record) throw missingWedding();
    const current = record.livestream;
    const nextUrl = youtubeUrl === undefined ? current?.youtubeUrl : youtubeUrl;
    const id = nextUrl ? youtubeVideoId(nextUrl) : null;
    if (isEnabled && !id) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Save a YouTube link before enabling guest viewing.",
        400,
      );
    }
    const next = {
      youtubeUrl: id ? `https://www.youtube.com/watch?v=${id}` : null,
      isEnabled: Boolean(id && (isEnabled ?? current?.isEnabled)),
      token: current?.token,
    };
    if (next.isEnabled && !next.token)
      next.token = randomBytes(32).toString("base64url");
    await Wedding.updateOne(
      filter,
      {
        $set: {
          "livestream.youtubeUrl": next.youtubeUrl,
          "livestream.isEnabled": next.isEnabled,
          ...(next.token && { "livestream.token": next.token }),
        },
      },
      { session, runValidators: true },
    );
    return settings(next);
  });
}

export async function getGuestLivestream(token: string) {
  if (!livestreamToken.safeParse(token).success) return null;
  await ensureWeddingStorage();
  const record = await Wedding.findOne({
    deletedAt: null,
    "livestream.token": token,
    "livestream.isEnabled": true,
  })
    .select("brideName groomName weddingDate livestream.youtubeUrl")
    .lean();
  const url = record?.livestream?.youtubeUrl;
  const id = url ? youtubeVideoId(url) : null;
  if (!record || !id) return null;
  return {
    name: `${record.brideName} & ${record.groomName}`,
    date: record.weddingDate,
    videoId: id,
  };
}
