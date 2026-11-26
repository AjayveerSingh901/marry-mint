import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import type { PhotoInput } from "../contracts";
import { matchesPhotoSignature } from "../photo-format";

const api = "https://www.googleapis.com/drive/v3";
const tokens = "https://oauth2.googleapis.com/token";
const config = z
  .object({
    GOOGLE_DRIVE_CLIENT_ID: z.string().min(1),
    GOOGLE_DRIVE_CLIENT_SECRET: z.string().min(1),
    GOOGLE_DRIVE_ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
  })
  .safeParse(process.env);

export const driveConfigured = config.success;
export const driveCallback = new URL("/api/gallery/drive/callback", env.appUrl)
  .href;

export function driveUnavailable() {
  return new AppError(
    "DRIVE_UNAVAILABLE",
    "Google Drive is unavailable. Ask the wedding creator to reconnect it.",
    503,
  );
}

function credentials() {
  if (!config.success) throw driveUnavailable();
  return config.data;
}

export function sealDriveValue(value: string, purpose: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(credentials().GOOGLE_DRIVE_ENCRYPTION_KEY, "hex"),
    iv,
  );
  cipher.setAAD(Buffer.from(purpose));
  return Buffer.concat([
    iv,
    cipher.update(value),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}

export function openDriveValue(value: string, purpose: string) {
  try {
    const bytes = Buffer.from(value, "base64url");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(credentials().GOOGLE_DRIVE_ENCRYPTION_KEY, "hex"),
      bytes.subarray(0, 12),
    );
    decipher.setAAD(Buffer.from(purpose));
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([
      decipher.update(bytes.subarray(12, -16)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw driveUnavailable();
  }
}

export function driveConsentUrl(state: string, challenge: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: credentials().GOOGLE_DRIVE_CLIENT_ID,
    redirect_uri: driveCallback,
    response_type: "code",
    state,
    access_type: "offline",
    prompt: "consent",
    code_challenge: challenge,
    code_challenge_method: "S256",
    scope: "openid https://www.googleapis.com/auth/drive.file",
  }).toString();
  return url.href;
}

async function request(url: string, init: RequestInit = {}) {
  try {
    return await fetch(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw driveUnavailable();
  }
}

async function json<T>(response: Response, schema: z.ZodType<T>) {
  if (!response.ok) throw driveUnavailable();
  const result = schema.safeParse(await response.json().catch(() => null));
  if (!result.success) throw driveUnavailable();
  return result.data;
}

async function tokenRequest(fields: Record<string, string>) {
  const config = credentials();
  return json(
    await request(tokens, {
      method: "POST",
      body: new URLSearchParams({
        client_id: config.GOOGLE_DRIVE_CLIENT_ID,
        client_secret: config.GOOGLE_DRIVE_CLIENT_SECRET,
        ...fields,
      }),
    }),
    z.object({
      access_token: z.string().min(1),
      refresh_token: z.string().min(1).optional(),
    }),
  );
}

export async function exchangeDriveCode(code: string, verifier: string) {
  const { access_token: access, refresh_token: refresh } = await tokenRequest({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: driveCallback,
  });
  if (!refresh) throw driveUnavailable();
  const { sub } = await json(
    await driveRequest(
      access,
      "https://openidconnect.googleapis.com/v1/userinfo",
    ),
    z.object({ sub: z.string().min(1) }),
  );
  return { access, refresh, subject: sub };
}

export async function driveAccess(encrypted: string, weddingId: string) {
  const { access_token } = await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: openDriveValue(encrypted, `drive-refresh:${weddingId}`),
  });
  return access_token;
}

function driveRequest(access: string, url: string, options: RequestInit = {}) {
  return request(url, {
    ...options,
    headers: { Authorization: `Bearer ${access}`, ...options.headers },
  });
}

const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,200}$/);
const fileId = z.object({ id: identifier });
const folderMime = "application/vnd.google-apps.folder";

export async function createDriveFolder(
  access: string,
  name: string,
  parent?: string,
) {
  const result = await json(
    await driveRequest(access, `${api}/files?fields=id`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        mimeType: folderMime,
        ...(parent && { parents: [parent] }),
      }),
    }),
    fileId,
  );
  return result.id;
}

export async function requireDriveFolder(
  access: string,
  id: string,
  parent?: string,
) {
  const folder = await json(
    await driveRequest(
      access,
      `${api}/files/${encodeURIComponent(id)}?fields=mimeType,trashed,parents`,
    ),
    z.object({
      mimeType: z.string(),
      trashed: z.boolean(),
      parents: z.array(identifier).optional(),
    }),
  );
  if (
    folder.trashed ||
    folder.mimeType !== folderMime ||
    (parent && !folder.parents?.includes(parent))
  )
    throw driveUnavailable();
}

export async function startDriveUpload(
  access: string,
  folder: string,
  info: PhotoInput,
) {
  const { ids } = await json(
    await driveRequest(access, `${api}/files/generateIds?count=1&space=drive`),
    z.object({ ids: z.tuple([identifier]) }),
  );
  const response = await driveRequest(
    access,
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Upload-Content-Type": info.mimeType,
        "X-Upload-Content-Length": String(info.sizeBytes),
        Origin: env.appUrl,
      },
      body: JSON.stringify({
        id: ids[0],
        name: info.filename,
        mimeType: info.mimeType,
        parents: [folder],
      }),
    },
  );
  const location = response.headers.get("location");
  if (!response.ok || !location) throw driveUnavailable();
  const uploadUrl = new URL(location);
  if (
    uploadUrl.origin !== "https://www.googleapis.com" ||
    !uploadUrl.pathname.startsWith("/upload/drive/")
  )
    throw driveUnavailable();
  return { id: ids[0], url: uploadUrl.href };
}

function mediaUrl(id: string) {
  return `${api}/files/${encodeURIComponent(id)}?alt=media`;
}

export async function driveMedia(access: string, id: string) {
  const response = await driveRequest(access, mediaUrl(id));
  if (!response.ok || !response.body) throw driveUnavailable();
  return response;
}

export async function verifyDriveUpload(
  access: string,
  id: string,
  staging: string,
  folder: string,
  info: PhotoInput,
) {
  const file = await json(
    await driveRequest(
      access,
      `${api}/files/${encodeURIComponent(id)}?fields=size,mimeType,parents,trashed`,
    ),
    z.object({
      size: z.string(),
      mimeType: z.string(),
      parents: z.array(identifier),
      trashed: z.boolean(),
    }),
  );
  const invalid = () =>
    new AppError(
      "INVALID_PHOTO",
      "This file does not match the selected photo format or size.",
      422,
    );
  if (
    Number(file.size) !== info.sizeBytes ||
    file.mimeType !== info.mimeType ||
    file.trashed ||
    !file.parents.some((parent) => parent === staging || parent === folder)
  )
    throw invalid();
  const prefix = await driveRequest(access, mediaUrl(id), {
    headers: { Range: "bytes=0-11" },
  });
  if (!prefix.ok || !prefix.body) throw driveUnavailable();
  const reader = prefix.body.getReader();
  const bytes = new Uint8Array(12);
  let length = 0;
  try {
    while (length < bytes.length) {
      const next = await reader.read();
      if (next.done) break;
      const data = next.value.subarray(0, bytes.length - length);
      bytes.set(data, length);
      length += data.length;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  if (!matchesPhotoSignature(bytes.subarray(0, length), info.mimeType))
    throw invalid();
  return { published: file.parents.includes(folder) };
}

export async function publishDrivePhoto(
  access: string,
  id: string,
  staging: string,
  folder: string,
) {
  const query = new URLSearchParams({
    addParents: folder,
    removeParents: staging,
    fields: "id",
  });
  await json(
    await driveRequest(
      access,
      `${api}/files/${encodeURIComponent(id)}?${query}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      },
    ),
    fileId,
  );
}

export async function trashDrivePhoto(access: string, id: string) {
  await json(
    await driveRequest(
      access,
      `${api}/files/${encodeURIComponent(id)}?fields=id`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: '{"trashed":true}',
      },
    ),
    fileId,
  );
}
