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
import sharp from "sharp";
import { z } from "zod";
import { maxPhotoBytes, type PhotoInput } from "@/modules/gallery/contracts";
import { matchesPhotoSignature } from "@/modules/gallery/photo-format";
import { AppError } from "@/server/http/errors";

const config = z
  .object({
    S3_REGION: z.string().regex(/^[a-z]{2}-[a-z]+-\d+$/),
    S3_BUCKET_NAME: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),
    S3_ACCESS_KEY_ID: z.string().trim().min(1),
    S3_SECRET_ACCESS_KEY: z.string().trim().min(1),
    S3_SESSION_TOKEN: z.string().optional(),
  })
  .safeParse(process.env);
const connection = config.data;
const client = connection
  ? new S3Client({
      region: connection.S3_REGION,
      credentials: {
        accessKeyId: connection.S3_ACCESS_KEY_ID,
        secretAccessKey: connection.S3_SECRET_ACCESS_KEY,
        sessionToken: connection.S3_SESSION_TOKEN || undefined,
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
  return { client, Bucket: connection.S3_BUCKET_NAME };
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

// Validate a bounded full decode without rewriting the original object.
export async function validatePhoto(bytes: Uint8Array, info: PhotoInput) {
  if (
    bytes.length !== info.sizeBytes ||
    bytes.length > maxPhotoBytes ||
    !matchesPhotoSignature(bytes, info.mimeType)
  )
    throw invalidPhoto();
  try {
    const image = sharp(bytes, {
      limitInputPixels: 64_000_000,
      failOn: "warning",
    });
    const metadata = await image.metadata();
    if (
      `image/${metadata.format}` !== info.mimeType ||
      (metadata.pages ?? 1) !== 1 ||
      !metadata.width ||
      !metadata.height
    )
      throw invalidPhoto();
    await image
      .timeout({ seconds: 10 })
      .resize(1, 1, { fit: "fill", fastShrinkOnLoad: false })
      .png()
      .toBuffer();
  } catch {
    throw invalidPhoto();
  }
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
  const object = await provider(() =>
    client.send(
      new GetObjectCommand({ Bucket, Key: stagingKey, IfMatch: head.ETag }),
    ),
  );
  const body = object.Body;
  if (
    !body ||
    object.ContentLength !== info.sizeBytes ||
    info.sizeBytes > maxPhotoBytes
  )
    throw invalidPhoto();
  const bytes = await provider(() => body.transformToByteArray());
  await validatePhoto(bytes, info);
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

export async function readPhotoObject(key: string) {
  const { client, Bucket } = storage();
  return provider(async () => {
    const result = await client.send(
      new GetObjectCommand({ Bucket, Key: key }),
      { abortSignal: AbortSignal.timeout(30_000) },
    );
    if (!result.Body) throw storageUnavailable();
    return result.Body.transformToWebStream();
  });
}

export async function deletePhotoObject(key: string) {
  const { client, Bucket } = storage();
  await provider(() =>
    client.send(new DeleteObjectCommand({ Bucket, Key: key })),
  );
}
