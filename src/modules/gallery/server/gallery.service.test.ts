import { beforeEach, expect, it, vi } from "vitest";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { signPhotoUpload } from "@/server/storage/r2";
import { changeGallerySettings, reservePhoto } from "./gallery.service";
import { Photo } from "./model";
import { ensureGalleryStorage } from "./storage";

vi.mock("@/modules/weddings/server/workspace-access", () => ({
  getPlanningWorkspace: vi.fn(),
}));
vi.mock("@/modules/weddings/server/planning-write", () => ({
  lockPlanningWedding: vi.fn(),
}));
vi.mock("@/modules/auth/server/rate-limit", () => ({
  limitPhotoIssuance: vi.fn(),
}));
vi.mock("@/server/storage/r2", () => ({
  photoStorageReady: true,
  signPhotoUpload: vi.fn(),
  uploadUrlSeconds: 600,
}));
vi.mock("./storage", () => ({ ensureGalleryStorage: vi.fn() }));

const originalWeddingId = "a".repeat(24);
const currentWeddingId = "b".repeat(24);
const userId = "c".repeat(24);
const info = {
  filename: "sample.jpg",
  mimeType: "image/jpeg",
  sizeBytes: 200,
  eventId: null,
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.mocked(getPlanningWorkspace).mockResolvedValue({
    user: { id: userId },
    wedding: { id: currentWeddingId, role: "ADMIN" },
  } as never);
});

it("rejects settings from a replacement wedding's old tab before opening a write transaction", async () => {
  const update = vi.spyOn(Wedding, "updateOne");

  await expect(
    changeGallerySettings("session", {
      expectedWeddingId: originalWeddingId,
      guestUploadsEnabled: true,
    }),
  ).rejects.toMatchObject({ code: "WEDDING_CHANGED", status: 409 });

  expect(ensureGalleryStorage).not.toHaveBeenCalled();
  expect(lockPlanningWedding).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
});

it("requires a wedding ID even when turning guest uploads off", async () => {
  await expect(
    changeGallerySettings("session", {
      guestUploadsEnabled: false,
    }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
});

it("updates settings under the existing wedding lock when the ID matches", async () => {
  const session = {};
  vi.mocked(ensureGalleryStorage).mockResolvedValue({
    connection: {
      transaction: (run: (value: unknown) => unknown) => run(session),
    },
  } as never);
  const update = vi
    .spyOn(Wedding, "updateOne")
    .mockResolvedValue({ matchedCount: 1 } as never);
  vi.spyOn(Wedding, "findOne").mockReturnValue({
    select: () => ({
      lean: async () => ({
        gallery: { isEnabled: false, guestUploadsEnabled: false },
      }),
    }),
  } as never);

  await expect(
    changeGallerySettings("session", {
      expectedWeddingId: currentWeddingId,
      guestUploadsEnabled: false,
    }),
  ).resolves.toMatchObject({ guestUploadsEnabled: false });

  expect(lockPlanningWedding).toHaveBeenCalledWith(
    { userId, weddingId: currentWeddingId },
    session,
  );
  expect(update).toHaveBeenCalledWith(
    { _id: currentWeddingId },
    {
      $set: {
        "gallery.isEnabled": false,
        "gallery.guestUploadsEnabled": false,
      },
    },
    { session },
  );
});

it("rejects a stale General memories upload before reserving it or signing a URL", async () => {
  const create = vi.spyOn(Photo, "create");
  await expect(
    reservePhoto(
      { session: "session" },
      {
        ...info,
        expectedWeddingId: originalWeddingId,
      },
    ),
  ).rejects.toMatchObject({ code: "WEDDING_CHANGED", status: 409 });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
  expect(lockPlanningWedding).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
  expect(signPhotoUpload).not.toHaveBeenCalled();
});

it("requires the displayed wedding ID for team reservations", async () => {
  await expect(
    reservePhoto({ session: "session" }, info),
  ).rejects.toMatchObject({
    code: "VALIDATION_ERROR",
    status: 400,
  });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
  expect(signPhotoUpload).not.toHaveBeenCalled();
});

it("reserves and signs a General memories upload for the matching wedding", async () => {
  const session = {};
  const membershipId = "d".repeat(24);
  vi.mocked(ensureGalleryStorage).mockResolvedValue({
    connection: {
      transaction: (run: (value: unknown) => unknown) => run(session),
    },
  } as never);
  vi.mocked(lockPlanningWedding).mockResolvedValue(membershipId as never);
  vi.spyOn(WeddingMembership, "findOne").mockReturnValue({
    select: () => ({ lean: async () => ({ _id: membershipId }) }),
  } as never);
  vi.spyOn(Photo, "countDocuments").mockReturnValue({
    session: async () => 0,
  } as never);
  const create = vi.spyOn(Photo, "create").mockResolvedValue([] as never);
  vi.mocked(signPhotoUpload).mockResolvedValue(
    "https://storage.example.test/photo",
  );

  const result = await reservePhoto(
    { session: "session" },
    {
      ...info,
      expectedWeddingId: currentWeddingId,
    },
  );

  expect(result.objectKey.startsWith(`staging/${currentWeddingId}/`)).toBe(
    true,
  );
  expect(create).toHaveBeenCalledWith(
    [
      expect.objectContaining({
        weddingId: currentWeddingId,
        eventId: null,
        uploadKey: result.objectKey,
      }),
    ],
    { session },
  );
  expect(signPhotoUpload).toHaveBeenCalledWith(
    result.objectKey,
    expect.objectContaining(info),
  );
});
