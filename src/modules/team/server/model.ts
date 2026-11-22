import "server-only";
import mongoose, { type InferSchemaType, type Model, Schema } from "mongoose";
import { roles } from "../contracts";
const schema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, required: true },
    email: { type: String, required: true, maxlength: 254 },
    emailNormalized: {
      type: String,
      required: true,
      maxlength: 254,
      select: false,
    },
    role: { type: String, enum: roles, required: true },
    tokenHash: { type: String, required: true, select: false },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"],
      required: true,
      default: "PENDING",
    },
    invitedByUserId: { type: Schema.Types.ObjectId, required: true },
    acceptedByUserId: { type: Schema.Types.ObjectId },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date },
  },
  { timestamps: true, collection: "wedding_member_invitations" },
);
schema.index({ tokenHash: 1 }, { unique: true });
schema.index(
  { weddingId: 1, emailNormalized: 1 },
  { unique: true, partialFilterExpression: { status: "PENDING" } },
);
schema.index({ weddingId: 1, status: 1, expiresAt: 1, createdAt: -1 });
type Invitation = InferSchemaType<typeof schema>;
export const TeamInvitation: Model<Invitation> =
  (mongoose.models.MarryMintTeamInvitation as Model<Invitation> | undefined) ??
  mongoose.model("MarryMintTeamInvitation", schema);
