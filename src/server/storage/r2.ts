import "server-only";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import type { PhotoInput } from "@/modules/gallery/contracts";
import { matchesPhotoSignature } from "@/modules/gallery/photo-format";
import { AppError } from "@/server/http/errors";

const config = z
  .object({
    R2_ACCOUNT_ID: z.string().regex(/^[a-f0-9]{32}$/i),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    R2_BUCKET_NAME: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),
  })
  .safeParse(process.env);

const localSimulator =
  process.env.NODE_ENV === "development" &&
  process.env.R2_LOCAL_SIMULATOR === "true";

// These credentials work only with the loopback Wrangler binding.
const connection = localSimulator
  ? {
      endpoint: "http://127.0.0.1:8787/cdn-cgi/local/r2/s3",
      bucket: "marry-mint-gallery-local",
      accessKeyId: "marry-mint-local",
      secretAccessKey: "marry-mint-local-only",
    }
  : config.success
    ? {
        endpoint: `https://${config.data.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        bucket: config.data.R2_BUCKET_NAME,
        accessKeyId: config.data.R2_ACCESS_KEY_ID,
        secretAccessKey: config.data.R2_SECRET_ACCESS_KEY,
      }
    : null;

const client = connection
  ? new S3Client({
      region: "auto",
      endpoint: connection.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: connection.accessKeyId,
        secretAccessKey: connection.secretAccessKey,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    })
  : null;

export const photoStorageReady = Boolean(client);
export const uploadUrlSeconds = 600;

export function storageUnavailable() {
  return new AppError(
    "PHOTO_STORAGE_UNAVAILABLE",
    "Photo storage is unavailable. Try again later.",
    503,
  );
}

function storage() {
  if (!client || !connection) throw storageUnavailable();
  return { client, Bucket: connection.bucket };
}

async function provider<T>(action: () => Promise<T>) {
  try {
    return await action();
  } catch (error) {
    if (
      error instanceof S3ServiceException &&
      [404, 412].includes(error.$metadata.httpStatusCode ?? 0)
    )
      throw new AppError(
        "UPLOAD_NOT_READY",
        "The uploaded file could not be verified. Retry the upload.",
        409,
      );
    throw storageUnavailable();
  }
}

export async function signPhotoUpload(key: string, info: PhotoInput) {
  const { client, Bucket } = storage();
  return provider(() =>
    getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket,
        Key: key,
        ContentType: info.mimeType,
        ContentLength: info.sizeBytes,
      }),
      {
        expiresIn: uploadUrlSeconds,
        signableHeaders: new Set(["content-type", "content-length"]),
      },
    ),
  );
}

function invalidPhoto() {
  return new AppError(
    "INVALID_PHOTO",
    "This file does not match the selected photo format or size.",
    422,
  );
}

export async function verifyAndCopyPhoto(
  stagingKey: string,
  finalKey: string,
  info: PhotoInput,
) {
  const { client, Bucket } = storage();
  const head = await provider(() =>
    client.send(new HeadObjectCommand({ Bucket, Key: stagingKey })),
  );
  if (
    !head.ETag ||
    head.ContentLength !== info.sizeBytes ||
    head.ContentType !== info.mimeType
  )
    throw invalidPhoto();
  const prefix = await provider(() =>
    client.send(
      new GetObjectCommand({
        Bucket,
        Key: stagingKey,
        Range: "bytes=0-11",
        IfMatch: head.ETag,
      }),
    ),
  );
  if (
    !prefix.Body ||
    prefix.ContentLength === undefined ||
    prefix.ContentLength > 12
  )
    throw invalidPhoto();
  const bytes = await provider(
    () =>
      prefix.Body?.transformToByteArray() ?? Promise.resolve(new Uint8Array()),
  );
  if (!matchesPhotoSignature(bytes, info.mimeType)) throw invalidPhoto();
  await provider(() =>
    client.send(
      new CopyObjectCommand({
        Bucket,
        Key: finalKey,
        CopySource: [Bucket, ...stagingKey.split("/")]
          .map(encodeURIComponent)
          .join("/"),
        CopySourceIfMatch: head.ETag,
        MetadataDirective: "REPLACE",
        ContentType: info.mimeType,
        CacheControl: "private, no-store",
      }),
    ),
  );
}

export async function signPhotoRead(key: string, attachment?: string) {
  const { client, Bucket } = storage();
  return provider(() =>
    getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket,
        Key: key,
        ...(attachment && {
          ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(attachment).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)}`,
        }),
      }),
      { expiresIn: 900 },
    ),
  );
}

export async function deletePhotoObject(key: string) {
  const { client, Bucket } = storage();
  await provider(() =>
    client.send(new DeleteObjectCommand({ Bucket, Key: key })),
  );
}
