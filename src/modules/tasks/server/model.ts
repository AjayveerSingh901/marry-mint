import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

const schema = new Schema(
  {
    weddingId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintWedding",
    },
    title: { type: String, trim: true, required: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    eventId: {
      type: Schema.Types.ObjectId,
      default: null,
      ref: "MarryMintEvent",
    },
    dueDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ["TODO", "COMPLETED"],
      default: "TODO",
      required: true,
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "tasks" },
);
schema.index({ weddingId: 1, createdAt: -1, _id: -1 });
schema.index({ weddingId: 1, status: 1, dueDate: 1, _id: 1 });
schema.index({ weddingId: 1, eventId: 1 });
export type TaskRecord = InferSchemaType<typeof schema>;
export const Task: Model<TaskRecord> =
  (mongoose.models.MarryMintTask as Model<TaskRecord> | undefined) ??
  mongoose.model("MarryMintTask", schema);
