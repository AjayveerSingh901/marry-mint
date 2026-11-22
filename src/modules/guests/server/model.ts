import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { rsvpStatuses } from "../contracts";

const schema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, trim: true, required: true, maxlength: 120 },
    email: { type: String, default: "", maxlength: 254 },
    emailNormalized: { type: String, default: "", select: false },
    phone: { type: String, default: "", maxlength: 40 },
    notes: { type: String, default: "", maxlength: 2000 },
    maxGuests: {
      type: Number,
      default: 1,
      min: 1,
      max: 10000,
      validate: Number.isInteger,
    },
    invitedEventIds: {
      type: [Schema.Types.ObjectId],
      default: [],
      validate: (ids: unknown[]) =>
        ids.length <= 100 && new Set(ids.map(String)).size === ids.length,
    },
    invitationToken: { type: String, required: true, select: false },
    invitationSentAt: { type: Date, default: null },
    lastReminderSentAt: { type: Date, default: null },
    reminderCount: { type: Number, default: 0 },
    rsvpStatus: {
      type: String,
      enum: rsvpStatuses,
      default: "PENDING",
      required: true,
    },
    attendingCount: {
      type: Number,
      default: null,
      min: 0,
      validate: (count: number | null) =>
        count === null || Number.isInteger(count),
    },
    rsvpUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "guests" },
);

schema.index({ invitationToken: 1 }, { unique: true });
schema.index(
  { weddingId: 1, name: 1, _id: 1 },
  { collation: { locale: "en", strength: 2 } },
);
schema.index({ weddingId: 1, rsvpStatus: 1 });
schema.index({ weddingId: 1, invitedEventIds: 1 });
export type GuestRecord = InferSchemaType<typeof schema>;
export const Guest: Model<GuestRecord> =
  (mongoose.models.MarryMintGuest as Model<GuestRecord> | undefined) ??
  mongoose.model("MarryMintGuest", schema);
