import { z } from "zod";

export const photoTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const maxWeddingBytes = 1_000_000_000;
export const maxPhotoBytes = 10 * 1024 * 1024;
export const maxPhotoBatch = 20;
export const galleryTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const photoId = z
  .string()
  .regex(/^[a-f0-9]{24}$/i)
  .toLowerCase();
export const photoInput = z.strictObject({
  filename: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[^\p{Cc}/\\]+$/u),
  mimeType: z.enum(photoTypes),
  sizeBytes: z.number().int().min(1).max(maxPhotoBytes),
  eventId: photoId.nullable().optional(),
});
export const teamPhotoInput = photoInput.extend({
  expectedWeddingId: photoId,
});
export const confirmPhotoInput = photoInput.extend({
  objectKey: z
    .string()
    .max(128)
    .regex(/^staging\/[a-f0-9]{24}\/[a-f0-9-]{36}$/),
});
export const gallerySettingsInput = z
  .strictObject({
    expectedWeddingId: photoId,
    guestUploadsEnabled: z.boolean().optional(),
    guestViewingEnabled: z.boolean().optional(),
    guestDownloadsEnabled: z.boolean().optional(),
  })
  .refine(
    ({ guestUploadsEnabled, guestViewingEnabled, guestDownloadsEnabled }) =>
      guestUploadsEnabled !== undefined ||
      guestViewingEnabled !== undefined ||
      guestDownloadsEnabled !== undefined,
  );
export const moderationStates = ["PENDING", "APPROVED", "REJECTED"] as const;
export const moderationInput = z.strictObject({
  expectedWeddingId: photoId,
  decision: z.enum(["APPROVED", "REJECTED"]),
});
export const galleryFilter = z.union([photoId, z.literal("other")]);
export const galleryQuery = z.strictObject({
  eventId: galleryFilter.optional(),
  moderation: z.enum(moderationStates).optional(),
  cursor: z.string().max(180).optional(),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});

export type PhotoInput = z.infer<typeof photoInput>;
export type ConfirmPhotoInput = z.infer<typeof confirmPhotoInput>;
export type GalleryQuery = z.infer<typeof galleryQuery>;
export type PhotoType = PhotoInput["mimeType"];
export type GalleryEvent = { id: string; name: string };
