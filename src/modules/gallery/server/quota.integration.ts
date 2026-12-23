import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import mongoose, { Types } from "mongoose";
import { expect, it } from "vitest";
import { getDatabaseCheckConfig } from "@/server/config/database-check";
import { Wedding } from "@/modules/weddings/server/models";
import { lockGallery } from "./access";
import { Photo } from "./model";
import { galleryUsage, requireCapacity, usageQuery } from "./quota";

it("serializes simultaneous reservations and measures the gallery quota query", async () => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const config = getDatabaseCheckConfig();
  if (config.dbName !== "marry_mint_test")
    throw new Error(
      "Use the dedicated marry_mint_test database for this check.",
    );
  const weddingId = new Types.ObjectId();
  const id = String(weddingId);
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const future = new Date(now.getTime() + 600000);
  const row = (
    status: "READY" | "PENDING" | "DELETED" | "CANCELLED" | "DELETING",
    sizeBytes: number,
    expiresAt = future,
  ) => {
    const key = `diagnostic/${id}/${randomUUID()}`;
    return {
      weddingId,
      originalFilename: "test.jpg",
      mimeType: "image/jpeg" as const,
      uploaderType: "GUEST" as const,
      sizeBytes,
      uploadKey: key,
      objectKey: key,
      status,
      expiresAt,
    };
  };
  try {
    await mongoose.connect(config.uri, {
      dbName: config.dbName,
      autoCreate: false,
      autoIndex: false,
      serverSelectionTimeoutMS: 10000,
    });
    await Photo.createCollection();
    await Photo.createIndexes();
    await Wedding.create({
      _id: weddingId,
      brideName: "Test",
      groomName: "Fixture",
      weddingDate: "2030-12-01",
      timeZone: "Asia/Kolkata",
      location: { formattedAddress: "Mumbai" },
      website: { slug: `test-${id}` },
      createdByUserId: new Types.ObjectId(),
      gallery: { token, isEnabled: true, guestUploadsEnabled: true },
    });
    await Photo.insertMany([
      ...Array.from({ length: 999 }, () => row("READY", 1000000)),
      row("DELETING", 999800),
      row("PENDING", 1000, now),
      row("DELETED", 5000),
      row("CANCELLED", 5000),
    ]);
    expect((await galleryUsage(id, now)).available).toBe(200);
    const reserve = () =>
      mongoose.connection.transaction(async (session) => {
        await lockGallery({ kind: "GUEST", token, weddingId: id }, session);
        await requireCapacity(id, 200, session, new Date());
        await Photo.create([row("PENDING", 200)], { session });
      });
    const results = await Promise.allSettled([reserve(), reserve()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "GALLERY_FULL" },
    });
    expect(await galleryUsage(id)).toMatchObject({
      available: 0,
      reserved: 200,
    });
    const plan = await usageQuery(id, new Date()).explain("executionStats");
    const serialized = JSON.stringify(plan);
    expect(serialized).toContain("IXSCAN");
    console.info(
      "Quota query metrics",
      serialized
        .match(
          /"(?:totalKeysExamined|totalDocsExamined|executionTimeMillis)":\d+/g,
        )
        ?.slice(0, 3),
    );
    await Photo.updateOne(
      { weddingId, status: "DELETING" },
      { $set: { status: "DELETED" } },
    );
    expect((await galleryUsage(id)).available).toBe(999800);
  } catch (error) {
    if (error instanceof Error && error.name === "AssertionError") throw error;
    throw new Error(
      "Gallery database check failed. Check the isolated replica set and indexes.",
    );
  } finally {
    try {
      if (mongoose.connection.readyState === 1) {
        await Photo.deleteMany({ weddingId });
        await Wedding.deleteOne({ _id: weddingId, "gallery.token": token });
      }
    } finally {
      await mongoose.disconnect();
    }
  }
}, 60000);
