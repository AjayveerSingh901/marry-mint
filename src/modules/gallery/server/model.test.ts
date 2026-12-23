import mongoose from "mongoose";
import { afterEach, expect, it, vi } from "vitest";

const name = "MarryMintPhoto";

afterEach(() => {
  mongoose.deleteModel(name);
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("validates current upload reservations after a development schema reload", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const legacy = mongoose.model(
    name,
    new mongoose.Schema(
      {
        filename: { type: String, required: true },
        uploaderType: { type: String, enum: ["TEAM", "GUEST"] },
      },
      { collection: "photos" },
    ),
  );
  const reservation = {
    weddingId: new mongoose.Types.ObjectId(),
    eventId: new mongoose.Types.ObjectId(),
    uploadedByMembershipId: new mongoose.Types.ObjectId(),
    originalFilename: "sample.jpg",
    uploaderType: "MEMBER",
    mimeType: "image/jpeg",
    sizeBytes: 100,
    uploadKey: "staging/wedding/sample",
    objectKey: "staging/wedding/sample",
    status: "PENDING",
    expiresAt: new Date(),
  };
  await expect(new legacy(reservation).validate()).rejects.toHaveProperty(
    "errors.filename",
  );
  const { Photo } = await import("./model");
  expect(Photo.collection.name).toBe("s3_photos");
  await expect(new Photo(reservation).validate()).resolves.toBeUndefined();
});
