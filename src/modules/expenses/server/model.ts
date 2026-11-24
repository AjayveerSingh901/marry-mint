import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { expenseCategories } from "../contracts";

const expenseSchema = new Schema(
  {
    weddingId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintWedding",
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
    currency: { type: String, enum: ["INR"], required: true, default: "INR" },
    expenseDate: { type: Date, required: true },
    category: { type: String, enum: expenseCategories, required: true },
    eventId: { type: Schema.Types.ObjectId, default: null },
    vendorId: { type: Schema.Types.ObjectId, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    createdByMembershipId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true, collection: "expenses" },
);

expenseSchema.index({ weddingId: 1, expenseDate: -1, _id: -1 });
expenseSchema.index({ weddingId: 1, category: 1, expenseDate: -1 });
expenseSchema.index({ weddingId: 1, eventId: 1, expenseDate: -1 });
expenseSchema.index({ weddingId: 1, vendorId: 1, expenseDate: -1 });

export type ExpenseRecord = InferSchemaType<typeof expenseSchema>;
export const Expense =
  (mongoose.models.MarryMintExpense as Model<ExpenseRecord> | undefined) ??
  mongoose.model<ExpenseRecord>("MarryMintExpense", expenseSchema);
