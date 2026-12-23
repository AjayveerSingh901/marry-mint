import sharp from "sharp";
import { S3Client, CopyObjectCommand } from "@aws-sdk/client-s3";
import lifecycle from "../../../scripts/s3/staging-lifecycle.json";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("signs both the browser MIME and byte length for a bounded private PUT", async () => {
  vi.stubEnv("S3_REGION", "ap-south-1");
  vi.stubEnv("S3_SESSION_TOKEN", "");
  vi.stubEnv("S3_ACCESS_KEY_ID", "offline-key");
  vi.stubEnv("S3_SECRET_ACCESS_KEY", "offline-secret");
  vi.stubEnv("S3_BUCKET_NAME", "offline-gallery");
  const { signPhotoUpload } = await import("./s3");
  const url = new URL(
    await signPhotoUpload("staging/wedding/photo", {
      filename: "photo.png",
      mimeType: "image/png",
      sizeBytes: 240,
    }),
  );
  expect(url.hostname).toBe("offline-gallery.s3.ap-south-1.amazonaws.com");
  expect(url.pathname).toBe("/staging/wedding/photo");
  expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
  expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
    expect.arrayContaining(["content-length", "content-type", "host"]),
  );
  expect(url.toString()).not.toContain("offline-secret");
});

it("fails safely without optional S3 values", async () => {
  vi.stubEnv("S3_BUCKET_NAME", "");
  const { photoStorageReady, readPhotoObject } = await import("./s3");
  expect(photoStorageReady).toBe(false);
  await expect(readPhotoObject("key")).rejects.toMatchObject({
    code: "PHOTO_STORAGE_UNAVAILABLE",
  });
});

it("expires only the staging prefix, leaving the confirmation recovery window intact", () => {
  expect(lifecycle.Rules).toEqual([
    {
      ID: "expire-gallery-staging",
      Status: "Enabled",
      Filter: { Prefix: "staging/" },
      Expiration: { Days: 2 },
    },
  ]);
});

it.each(["jpeg", "png", "webp"] as const)(
  "decodes %s and rejects a signature-only file",
  async (format) => {
    const { validatePhoto } = await import("./s3");
    const image = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "white" },
    })
      .toFormat(format)
      .toBuffer();
    const info = {
      filename: "example",
      mimeType: `image/${format}` as const,
      sizeBytes: image.length,
    };
    await validatePhoto(image, info);
    await expect(
      validatePhoto(image.subarray(0, 12), { ...info, sizeBytes: 12 }),
    ).rejects.toMatchObject({ code: "INVALID_PHOTO" });
  },
);

it("pins validation and copy to the same S3 object and never copies corrupt data", async () => {
  vi.stubEnv("S3_REGION", "ap-south-1");
  vi.stubEnv("S3_ACCESS_KEY_ID", "offline");
  vi.stubEnv("S3_SECRET_ACCESS_KEY", "offline");
  vi.stubEnv("S3_BUCKET_NAME", "offline-gallery");
  const { verifyAndCopyPhoto } = await import("./s3");
  const image = await sharp({
    create: { width: 8, height: 8, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const info = {
    filename: "photo.png",
    mimeType: "image/png" as const,
    sizeBytes: image.length,
  };
  const head = {
    ETag: "original",
    ContentLength: image.length,
    ContentType: info.mimeType,
  };
  const send = vi
    .spyOn(
      S3Client.prototype as {
        send(command: { input: unknown }): Promise<unknown>;
      },
      "send",
    )
    .mockResolvedValueOnce(head)
    .mockResolvedValueOnce({
      ...head,
      Body: { transformToByteArray: async () => image },
    })
    .mockResolvedValueOnce({});
  await verifyAndCopyPhoto("staging/x", "weddings/x", info);
  expect(send.mock.calls[1][0].input).toMatchObject({ IfMatch: "original" });
  expect(send.mock.calls[2][0]).toBeInstanceOf(CopyObjectCommand);
  expect(send.mock.calls[2][0].input).toMatchObject({
    CopySourceIfMatch: "original",
    Key: "weddings/x",
  });
  send
    .mockClear()
    .mockResolvedValueOnce(head)
    .mockResolvedValueOnce({
      ...head,
      Body: { transformToByteArray: async () => Buffer.alloc(image.length) },
    });
  await expect(
    verifyAndCopyPhoto("staging/x", "weddings/x", info),
  ).rejects.toMatchObject({ code: "INVALID_PHOTO" });
  expect(send).toHaveBeenCalledTimes(2);
});
