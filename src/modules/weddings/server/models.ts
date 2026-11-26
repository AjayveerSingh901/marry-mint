import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { weddingSchema as weddingInputSchema } from "../contracts";

const weddingSchema = new Schema(
  {
    brideName: { type: String, required: true, trim: true, maxlength: 120 },
    groomName: { type: String, required: true, trim: true, maxlength: 120 },
    weddingDate: {
      type: String,
      required: true,
      validate: (value: string) =>
        weddingInputSchema.shape.weddingDate.safeParse(value).success,
    },
    weddingTime: {
      type: String,
      validate: (value: string) =>
        weddingInputSchema.shape.weddingTime.safeParse(value).success,
    },
    timeZone: {
      type: String,
      required: true,
      maxlength: 100,
      validate: (value: string) =>
        weddingInputSchema.shape.timeZone.safeParse(value).success,
    },
    title: { type: String, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    location: {
      formattedAddress: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
      },
    },
    website: {
      slug: { type: String, required: true },
      theme: { type: String, default: "CLASSIC" },
      isPublished: { type: Boolean, default: false },
    },
    livestream: {
      youtubeUrl: { type: String, default: null },
      isEnabled: { type: Boolean, default: false },
      token: { type: String, select: false },
    },
    gallery: {
      token: { type: String, required: true, select: false },
      isEnabled: { type: Boolean, default: false },
      guestUploadsEnabled: { type: Boolean, default: false },
      guestViewingEnabled: { type: Boolean, default: false },
      guestDownloadsEnabled: { type: Boolean, default: false },
      drive: {
        folderId: String,
        stagingFolderId: String,
        subject: String,
        refresh: { type: String, select: false },
        connected: { type: Boolean, default: false },
      },
    },
    createdByUserId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintUser",
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "weddings" },
);
weddingSchema.index({ "website.slug": 1 }, { unique: true });
weddingSchema.index({ "livestream.token": 1 }, { unique: true, sparse: true });
weddingSchema.index({ "gallery.token": 1 }, { unique: true });

const membershipSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintUser",
    },
    weddingId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintWedding",
    },
    role: { type: String, required: true, enum: ["ADMIN", "MANAGER"] },
    joinedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true, collection: "wedding_memberships" },
);
membershipSchema.index({ userId: 1 }, { unique: true });
membershipSchema.index({ weddingId: 1, userId: 1 }, { unique: true });

type WeddingRecord = InferSchemaType<typeof weddingSchema>;
type MembershipRecord = InferSchemaType<typeof membershipSchema>;
const development = process.env.NODE_ENV === "development";
export const Wedding: Model<WeddingRecord> =
  (development
    ? undefined
    : (mongoose.models.MarryMintWedding as Model<WeddingRecord> | undefined)) ??
  mongoose.model("MarryMintWedding", weddingSchema, undefined, {
    overwriteModels: development,
  });
export const WeddingMembership: Model<MembershipRecord> =
  (mongoose.models.MarryMintWeddingMembership as
    Model<MembershipRecord> | undefined) ??
  mongoose.model("MarryMintWeddingMembership", membershipSchema);
