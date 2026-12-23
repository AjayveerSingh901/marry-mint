import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { maxPhotoBytes, moderationStates, photoTypes } from "../contracts";

const photoSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true },
    eventId: { type: Schema.Types.ObjectId, default: null },
    uploaderType: { type: String, enum: ["MEMBER", "GUEST"], required: true },
    uploadedByMembershipId: { type: Schema.Types.ObjectId, default: null },
    originalFilename: { type: String, required: true, maxlength: 200 },
    mimeType: { type: String, enum: photoTypes, required: true },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
      max: maxPhotoBytes,
      validate: Number.isInteger,
    },
    uploadKey: { type: String, required: true, unique: true },
    objectKey: { type: String, required: true, unique: true },
    moderation: { type: String, enum: moderationStates, default: "PENDING" },
    status: {
      type: String,
      enum: ["PENDING", "CANCELLED", "READY", "DELETING", "DELETED"],
      required: true,
    },
    expiresAt: { type: Date, required: true },
  },
  { collection: "s3_photos", timestamps: true },
);
// Cover the quota sum and bound the pending scan by reservation expiry.
photoSchema.index({ weddingId: 1, status: 1, expiresAt: 1, sizeBytes: 1 });
photoSchema.index({ weddingId: 1, status: 1, createdAt: -1, _id: -1 });
photoSchema.index({
  weddingId: 1,
  status: 1,
  moderation: 1,
  createdAt: -1,
  _id: -1,
});
photoSchema.index({
  weddingId: 1,
  status: 1,
  eventId: 1,
  createdAt: -1,
  _id: -1,
});

type PhotoRecord = InferSchemaType<typeof photoSchema>;
const modelName = "MarryMintPhoto";
const development = process.env.NODE_ENV === "development";

// Hot reload can keep a compiled model after its schema has changed.
export const Photo =
  (development
    ? undefined
    : (mongoose.models[modelName] as Model<PhotoRecord> | undefined)) ??
  mongoose.model<PhotoRecord>(modelName, photoSchema, undefined, {
    overwriteModels: development,
  });
