import { expect, it } from "vitest";
import { confirmPhotoInput, maxPhotoBytes, photoInput } from "./contracts";
import { matchesPhotoSignature } from "./photo-format";

const photo = { filename: "Haldi.jpg", mimeType: "image/jpeg", sizeBytes: 500 };

it("bounds photo metadata and permits only supported raster formats", () => {
  expect(photoInput.safeParse(photo).success).toBe(true);
  for (const change of [
    { sizeBytes: maxPhotoBytes + 1 },
    { sizeBytes: 0 },
    { mimeType: "image/svg+xml" },
    { mimeType: "video/mp4" },
    { filename: "../another.jpg" },
    { weddingId: "a".repeat(24) },
  ])
    expect(photoInput.safeParse({ ...photo, ...change }).success).toBe(false);
  expect(
    confirmPhotoInput.safeParse({ ...photo, objectKey: "weddings/another/key" })
      .success,
  ).toBe(false);
});

it("checks that uploaded bytes match the declared MIME", () => {
  expect(
    matchesPhotoSignature(Uint8Array.of(0xff, 0xd8, 0xff), "image/jpeg"),
  ).toBe(true);
  const png = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
  expect(matchesPhotoSignature(png, "image/png")).toBe(true);
  expect(matchesPhotoSignature(png, "image/jpeg")).toBe(false);
  expect(
    matchesPhotoSignature(
      new TextEncoder().encode("RIFF0000WEBP"),
      "image/webp",
    ),
  ).toBe(true);
  expect(
    matchesPhotoSignature(new TextEncoder().encode("RIFF0000"), "image/webp"),
  ).toBe(false);
});
