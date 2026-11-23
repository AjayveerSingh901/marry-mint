import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, maxlength: 254 },
    emailNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    passwordVersion: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "users" },
);
userSchema.index({ emailNormalized: 1 }, { unique: true });

const sessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintUser",
    },
    tokenHash: { type: String, required: true, select: false },
    passwordVersion: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "sessions" },
);
sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ userId: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const passwordResetSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "MarryMintUser",
    },
    tokenHash: { type: String, required: true, select: false },
    passwordVersion: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
    usedAt: Date,
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "password_reset_tokens",
  },
);
passwordResetSchema.index({ tokenHash: 1 }, { unique: true });
passwordResetSchema.index({ userId: 1 });
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    count: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: "auth_rate_limits" },
);
counterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

type UserRecord = InferSchemaType<typeof userSchema>;
type SessionRecord = InferSchemaType<typeof sessionSchema>;
type PasswordResetRecord = InferSchemaType<typeof passwordResetSchema>;
type CounterRecord = InferSchemaType<typeof counterSchema>;

export const User: Model<UserRecord> =
  (mongoose.models.MarryMintUser as Model<UserRecord> | undefined) ??
  mongoose.model<UserRecord>("MarryMintUser", userSchema);
export const Session: Model<SessionRecord> =
  (mongoose.models.MarryMintSession as Model<SessionRecord> | undefined) ??
  mongoose.model<SessionRecord>("MarryMintSession", sessionSchema);
export const PasswordReset: Model<PasswordResetRecord> =
  (mongoose.models.MarryMintPasswordReset as
    Model<PasswordResetRecord> | undefined) ??
  mongoose.model<PasswordResetRecord>(
    "MarryMintPasswordReset",
    passwordResetSchema,
  );
export const AuthRateLimit: Model<CounterRecord> =
  (mongoose.models.MarryMintAuthRateLimit as
    Model<CounterRecord> | undefined) ??
  mongoose.model<CounterRecord>("MarryMintAuthRateLimit", counterSchema);
