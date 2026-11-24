import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("signs both the browser MIME and byte length for a bounded private PUT", async () => {
  vi.stubEnv("R2_ACCOUNT_ID", "a".repeat(32));
  vi.stubEnv("R2_ACCESS_KEY_ID", "offline-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "offline-secret");
  vi.stubEnv("R2_BUCKET_NAME", "offline-gallery");
  const { signPhotoUpload } = await import("./r2");
  const url = new URL(
    await signPhotoUpload("staging/wedding/photo", {
      filename: "photo.png",
      mimeType: "image/png",
      sizeBytes: 240,
    }),
  );
  expect(url.hostname).toBe(`${"a".repeat(32)}.r2.cloudflarestorage.com`);
  expect(url.pathname).toBe("/offline-gallery/staging/wedding/photo");
  expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
  expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
    expect.arrayContaining(["content-length", "content-type", "host"]),
  );
  expect(url.toString()).not.toContain("offline-secret");
});

it("fails safely without optional R2 values", async () => {
  vi.stubEnv("R2_ACCOUNT_ID", "");
  const { photoStorageReady, signPhotoRead } = await import("./r2");
  expect(photoStorageReady).toBe(false);
  await expect(signPhotoRead("key")).rejects.toMatchObject({
    code: "PHOTO_STORAGE_UNAVAILABLE",
  });
});

it("does not enable the local simulator in a production build", async () => {
  vi.stubEnv("R2_ACCOUNT_ID", "");
  vi.stubEnv("R2_LOCAL_SIMULATOR", "true");
  vi.stubEnv("NODE_ENV", "production");
  const { photoStorageReady } = await import("./r2");
  expect(photoStorageReady).toBe(false);
});
