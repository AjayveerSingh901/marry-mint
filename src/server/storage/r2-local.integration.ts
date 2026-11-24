import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("uploads, verifies, downloads, and removes a sample photo through the loopback simulator", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("R2_LOCAL_SIMULATOR", "true");
  const storage = await import("./r2");
  const run = randomUUID();
  const staging = `staging/smoke-test/${run}`;
  const published = `weddings/smoke-test/photos/${run}`;
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mMAAQAABQABoIJjAAAABJRU5ErkJggg==",
    "base64",
  );
  const info = {
    filename: "sample.png",
    mimeType: "image/png",
    sizeBytes: png.length,
  } as const;
  const uploadUrl = await storage.signPhotoUpload(staging, info);
  expect(new URL(uploadUrl).origin).toBe("http://127.0.0.1:8787");
  const signal = AbortSignal.timeout(10_000);
  const origin = "http://localhost:3000";
  try {
    const preflight = await fetch(uploadUrl, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "content-type",
      },
      signal,
    });
    expect(preflight.ok).toBe(true);
    expect([origin, "*"]).toContain(
      preflight.headers.get("Access-Control-Allow-Origin"),
    );
    const sent = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": info.mimeType, Origin: origin },
      body: png,
      signal,
    });
    expect(sent.ok).toBe(true);
    expect([origin, "*"]).toContain(
      sent.headers.get("Access-Control-Allow-Origin"),
    );
    await storage.verifyAndCopyPhoto(staging, published, info);
    await storage.deletePhotoObject(staging);
    const readUrl = await storage.signPhotoRead(published, info.filename);
    const downloaded = await fetch(readUrl, { signal });
    expect(downloaded.ok).toBe(true);
    expect(downloaded.headers.get("Content-Type")).toBe(info.mimeType);
    expect(Buffer.from(await downloaded.arrayBuffer())).toEqual(png);
    await storage.deletePhotoObject(published);
    const missing = await fetch(readUrl, { signal });
    expect(missing.status).toBe(404);
    await missing.body?.cancel();
  } finally {
    await Promise.allSettled([
      storage.deletePhotoObject(staging),
      storage.deletePhotoObject(published),
    ]);
  }
}, 20_000);
