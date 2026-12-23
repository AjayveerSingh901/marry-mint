import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import sharp from "sharp";
import { it } from "vitest";

it("checks the Mumbai development bucket with disposable objects", async () => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  if (
    process.env.NODE_ENV === "production" ||
    process.env.S3_BUCKET_NAME !== "marry-mint-gallery-dev-8c47e2" ||
    process.env.S3_REGION !== "ap-south-1"
  )
    throw new Error(
      "S3 check requires the Marry Mint Mumbai development bucket.",
    );
  const storage = await import("./s3");
  if (!storage.photoStorageReady)
    throw new Error("Missing S3 development credentials.");
  const id = randomUUID();
  const staging = `staging/diagnostic/${id}`;
  const final = `weddings/diagnostic/photos/${id}`;
  const bytes = await sharp({
    create: { width: 4, height: 4, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const info = {
    filename: "check.png",
    mimeType: "image/png" as const,
    sizeBytes: bytes.length,
  };
  let step = "signing";
  const failures: string[] = [];
  try {
    const url = await storage.signPhotoUpload(staging, info);
    step = "localhost CORS";
    const origin = "http://localhost:3000";
    const preflight = await fetch(url, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "content-type",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (
      !preflight.ok ||
      preflight.headers.get("access-control-allow-origin") !== origin
    )
      throw Error();
    step = "PUT";
    const uploaded = await fetch(url, {
      method: "PUT",
      body: new Uint8Array(bytes),
      headers: { "Content-Type": info.mimeType, Origin: origin },
      signal: AbortSignal.timeout(10000),
    });
    if (!uploaded.ok) throw Error();
    step = "verification and copy";
    await storage.verifyAndCopyPhoto(staging, final, info);
    step = "private read";
    const result = await new Response(
      await storage.readPhotoObject(final),
    ).arrayBuffer();
    if (!bytes.equals(Buffer.from(result))) throw Error();
  } catch {
    failures.push(
      `Development S3 check failed during ${step}. Check region, credentials, CORS and scoped object permissions.`,
    );
  }
  const cleanup = await Promise.allSettled(
    [staging, final].map(storage.deletePhotoObject),
  );
  if (cleanup.some((result) => result.status === "rejected"))
    failures.push(
      `Check development DeleteObject permission. Inspect diagnostic ID ${id} for cleanup.`,
    );
  if (failures.length) throw new Error(failures.join(" "));
}, 60000);
