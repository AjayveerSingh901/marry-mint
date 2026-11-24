import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { vendorCategories } from "../contracts";

const vendorSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, enum: vendorCategories, required: true },
    contactPerson: { type: String, trim: true, maxlength: 200, default: "" },
    phone: { type: String, trim: true, maxlength: 50, default: "" },
    email: { type: String, trim: true, maxlength: 254, default: "" },
    address: { type: String, trim: true, maxlength: 500, default: "" },
    website: { type: String, trim: true, maxlength: 500, default: "" },
    totalAgreedCostPaise: {
      type: Number,
      min: 0,
      validate: (value: number | null) =>
        value === null || Number.isSafeInteger(value),
      default: null,
    },
    eventIds: { type: [Schema.Types.ObjectId], default: [] },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    source: {
      type: String,
      enum: ["MANUAL"],
      required: true,
      default: "MANUAL",
    },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "vendors" },
);
vendorSchema.index({ weddingId: 1, archivedAt: 1, name: 1, _id: 1 });

export type VendorRecord = InferSchemaType<typeof vendorSchema>;
export const Vendor =
  (mongoose.models.MarryMintVendor as Model<VendorRecord> | undefined) ??
  mongoose.model<VendorRecord>("MarryMintVendor", vendorSchema);
