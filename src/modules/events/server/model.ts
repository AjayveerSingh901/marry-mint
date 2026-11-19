import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { eventTypes } from "../contracts";

const schema = new Schema(
  {
    weddingId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintWedding",
    },
    name: { type: String, trim: true, required: true, maxlength: 200 },
    type: { type: String, enum: eventTypes, default: null },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    venueName: { type: String, trim: true, maxlength: 200, default: "" },
    address: { type: String, trim: true, maxlength: 1000, default: "" },
    description: { type: String, trim: true, maxlength: 5000, default: "" },
    dressCode: { type: String, trim: true, maxlength: 500, default: "" },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "events" },
);
schema.pre("validate", function () {
  if (this.endsAt && this.startsAt && this.endsAt <= this.startsAt)
    this.invalidate("endsAt", "End time must follow start time.");
});
schema.index({ weddingId: 1, startsAt: 1, _id: 1 });
schema.index({ weddingId: 1, archivedAt: 1 });
export type EventRecord = InferSchemaType<typeof schema>;
export const Event: Model<EventRecord> =
  (mongoose.models.MarryMintEvent as Model<EventRecord> | undefined) ??
  mongoose.model("MarryMintEvent", schema);
