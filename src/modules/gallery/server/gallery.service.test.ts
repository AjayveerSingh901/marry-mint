import { beforeEach, expect, it, vi } from "vitest";
import { Wedding, WeddingMembership } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  deletePhotoObject,
  verifyAndCopyPhoto,
  readPhotoObject,
  signPhotoUpload,
} from "@/server/storage/s3";
import {
  cancelPhoto,
  confirmPhoto,
  downloadTeamPhoto,
  teamPhotoMedia,
  removeTeamPhoto,
  changeGallerySettings,
  countPendingGuestPhotos,
  guestPhotoMedia,
  moderatePhoto,
  reservePhoto,
} from "./gallery.service";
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
vi.mock("@/server/storage/s3", () => ({
  photoStorageReady: true,
  signPhotoUpload: vi.fn(),
  deletePhotoObject: vi.fn(async () => {}),
  verifyAndCopyPhoto: vi.fn(async () => {}),
  readPhotoObject: vi.fn(),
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
    wedding: { id: currentWeddingId, role: "ADMIN", isCreator: true },
  } as never);
});

it("counts only ready guest photos awaiting review for the current wedding", async () => {
  const count = vi.spyOn(Photo, "countDocuments").mockResolvedValue(4);
  await expect(countPendingGuestPhotos(currentWeddingId)).resolves.toBe(4);
  expect(count).toHaveBeenCalledWith({
    weddingId: currentWeddingId,
    status: "READY",
    uploaderType: "GUEST",
    moderation: { $in: ["PENDING", null] },
  });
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
  const galleryQuery = {
    session: () => galleryQuery,
    select: () => ({
      lean: async () => ({
        gallery: { isEnabled: false, guestUploadsEnabled: false },
      }),
    }),
  };
  vi.spyOn(Wedding, "findOne").mockReturnValue(galleryQuery as never);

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
        "gallery.guestViewingEnabled": false,
        "gallery.guestDownloadsEnabled": false,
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

it.each([0, 999_999_800, 999_999_801])(
  "checks the wedding quota before signing with %i bytes reserved",
  async (bytes) => {
    const session = {};
    const membershipId = "d".repeat(24);
    vi.mocked(ensureGalleryStorage).mockResolvedValue({
      connection: {
        transaction: (run: (value: unknown) => unknown) => run(session),
      },
    } as never);
    vi.mocked(lockPlanningWedding).mockResolvedValue(membershipId as never);
    vi.spyOn(Wedding, "findOne").mockReturnValue({
      select: () => ({ lean: async () => null }),
    } as never);
    vi.spyOn(Wedding, "exists").mockReturnValue({
      session: async () => ({ _id: currentWeddingId }),
    } as never);
    vi.spyOn(WeddingMembership, "findOne").mockReturnValue({
      select: () => ({ lean: async () => ({ _id: membershipId }) }),
    } as never);
    vi.spyOn(Photo, "aggregate").mockReturnValue({
      session: async () => [{ bytes }],
    } as never);
    const create = vi.spyOn(Photo, "create").mockResolvedValue([] as never);
    vi.mocked(signPhotoUpload).mockResolvedValue(
      "https://storage.example.test/photo",
    );

    if (bytes === 999_999_801) {
      await expect(
        reservePhoto(
          { session: "session" },
          { ...info, expectedWeddingId: currentWeddingId },
        ),
      ).rejects.toMatchObject({ code: "GALLERY_FULL" });
      expect(create).not.toHaveBeenCalled();
      expect(signPhotoUpload).not.toHaveBeenCalled();
      return;
    }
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
  },
);

it("requires creator identity even for another Admin changing guest access", async () => {
  vi.mocked(getPlanningWorkspace).mockResolvedValue({
    user: { id: userId },
    wedding: { id: currentWeddingId, role: "ADMIN", isCreator: false },
  } as never);
  await expect(
    changeGallerySettings("session", {
      expectedWeddingId: currentWeddingId,
      guestViewingEnabled: true,
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
});

it("rejects a Manager's attempt to approve a photo", async () => {
  vi.mocked(getPlanningWorkspace).mockResolvedValue({
    user: { id: userId },
    wedding: { id: currentWeddingId, role: "MANAGER", isCreator: false },
  } as never);
  await expect(
    moderatePhoto("session", userId, {
      expectedWeddingId: currentWeddingId,
      decision: "APPROVED",
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
});

it("only selects ready approved media in the token's wedding and blocks disabled downloads", async () => {
  vi.spyOn(Wedding, "findOne").mockReturnValue({
    select: () => ({
      lean: async () => ({
        _id: currentWeddingId,
        brideName: "Ananya",
        groomName: "Kabir",
        gallery: {
          guestViewingEnabled: true,
          guestDownloadsEnabled: false,
          guestUploadsEnabled: false,
        },
      }),
    }),
  } as never);
  const findPhoto = vi
    .spyOn(Photo, "findOne")
    .mockReturnValue({ lean: async () => null } as never);
  const token = "g".repeat(43);
  await expect(guestPhotoMedia(token, userId, true)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(findPhoto).not.toHaveBeenCalled();
  await expect(guestPhotoMedia(token, userId, false)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(findPhoto).toHaveBeenCalledWith({
    _id: userId,
    weddingId: currentWeddingId,
    status: "READY",
    moderation: "APPROVED",
  });
});

const upload = {
  ...info,
  objectKey: `staging/${currentWeddingId}/12345678-1234-1234-1234-123456789abc`,
};
const memberId = "d".repeat(24);
function query(value: unknown) {
  const result = {
    select: () => result,
    session: () => result,
    lean: async () => value,
  };
  return result as never;
}
function prepareUpload() {
  vi.mocked(ensureGalleryStorage).mockResolvedValue({
    connection: { transaction: (fn: (session: unknown) => unknown) => fn({}) },
  } as never);
  vi.mocked(lockPlanningWedding).mockResolvedValue(memberId as never);
  vi.spyOn(WeddingMembership, "findOne").mockReturnValue(
    query({ _id: memberId }),
  );
}

it("only releases the current uploader's pending reservation, once", async () => {
  prepareUpload();
  const change = vi
    .spyOn(Photo, "updateOne")
    .mockResolvedValueOnce({ modifiedCount: 1 } as never)
    .mockResolvedValueOnce({ modifiedCount: 0 } as never);
  await cancelPhoto({ session: "s" }, upload);
  await cancelPhoto({ session: "s" }, upload);
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({
      status: "PENDING",
      weddingId: currentWeddingId,
      uploadKey: upload.objectKey,
      uploadedByMembershipId: memberId,
    }),
    { $set: { status: "CANCELLED" } },
  );
  expect(deletePhotoObject).toHaveBeenCalledExactlyOnceWith(upload.objectKey);
});
it("cannot publish a cancelled reservation", async () => {
  prepareUpload();
  vi.spyOn(Photo, "findOne").mockReturnValue(query({ status: "CANCELLED" }));
  await expect(confirmPhoto({ session: "s" }, upload)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(verifyAndCopyPhoto).not.toHaveBeenCalled();
});
it("returns a previously confirmed id without recopying", async () => {
  prepareUpload();
  vi.spyOn(Photo, "findOne").mockReturnValue(
    query({ _id: userId, status: "READY" }),
  );
  expect(await confirmPhoto({ session: "s" }, upload)).toEqual({ id: userId });
  expect(verifyAndCopyPhoto).not.toHaveBeenCalled();
});
it("rechecks capacity for a late confirmation and discards only its unpublished copy", async () => {
  prepareUpload();
  vi.spyOn(Photo, "findOne")
    .mockReturnValueOnce(
      query({ status: "PENDING", expiresAt: new Date(Date.now() - 5000) }),
    )
    .mockReturnValue(query(null));
  vi.spyOn(Photo, "aggregate").mockReturnValue({
    session: async () => [{ bytes: 999999999 }],
  } as never);
  const publish = vi.spyOn(Photo, "findOneAndUpdate");
  await expect(confirmPhoto({ session: "s" }, upload)).rejects.toMatchObject({
    code: "GALLERY_FULL",
  });
  expect(publish).not.toHaveBeenCalled();
  expect(deletePhotoObject).toHaveBeenCalledExactlyOnceWith(
    vi.mocked(verifyAndCopyPhoto).mock.calls[0][1],
  );
});
it("does not remove a possibly committed object after an ambiguous database error", async () => {
  prepareUpload();
  vi.spyOn(Photo, "findOne")
    .mockReturnValueOnce(
      query({ status: "PENDING", expiresAt: new Date(Date.now() + 5000) }),
    )
    .mockReturnValue(query(null));
  vi.spyOn(Photo, "findOneAndUpdate").mockImplementation(() => {
    throw new Error("unknown commit");
  });
  await expect(confirmPhoto({ session: "s" }, upload)).rejects.toThrow(
    "unknown commit",
  );
  expect(deletePhotoObject).not.toHaveBeenCalled();
});
it("cleans up a copy if the guest link closes during confirmation", async () => {
  prepareUpload();
  vi.spyOn(Wedding, "findOne").mockReturnValue(
    query({ _id: currentWeddingId }),
  );
  vi.spyOn(Wedding, "findOneAndUpdate").mockReturnValue(query(null));
  vi.spyOn(Photo, "findOne").mockReturnValue(
    query({ status: "PENDING", expiresAt: new Date(Date.now() + 1000) }),
  );
  const publish = vi.spyOn(Photo, "findOneAndUpdate");
  await expect(
    confirmPhoto({ token: "g".repeat(43) }, upload),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(publish).not.toHaveBeenCalled();
  expect(deletePhotoObject).toHaveBeenCalledExactlyOnceWith(
    vi.mocked(verifyAndCopyPhoto).mock.calls[0][1],
  );
});
it("does not reserve bytes if signing fails", async () => {
  prepareUpload();
  vi.spyOn(Photo, "aggregate").mockReturnValue({
    session: async () => [],
  } as never);
  const create = vi.spyOn(Photo, "create");
  vi.mocked(signPhotoUpload).mockRejectedValueOnce(new Error("signing failed"));
  await expect(
    reservePhoto(
      { session: "s" },
      { ...info, expectedWeddingId: currentWeddingId },
    ),
  ).rejects.toThrow("signing failed");
  expect(create).not.toHaveBeenCalled();
});
it("releases a corrupt upload on verification failure", async () => {
  prepareUpload();
  vi.spyOn(Photo, "findOne")
    .mockReturnValueOnce(
      query({ status: "PENDING", expiresAt: new Date(Date.now() + 1000) }),
    )
    .mockReturnValue(query(null));
  vi.mocked(verifyAndCopyPhoto).mockRejectedValueOnce(
    new AppError("INVALID_PHOTO", "Invalid", 422),
  );
  vi.spyOn(Photo, "updateOne").mockResolvedValueOnce({
    modifiedCount: 1,
  } as never);
  await expect(confirmPhoto({ session: "s" }, upload)).rejects.toMatchObject({
    code: "INVALID_PHOTO",
  });
  expect(deletePhotoObject).toHaveBeenCalledExactlyOnceWith(upload.objectKey);
});
const ready = {
  _id: userId,
  weddingId: currentWeddingId,
  objectKey: "weddings/test/photos/photo",
  status: "READY",
};
it.each(["storage", "database"])(
  "resumes deletion after a %s failure and tolerates duplicate requests",
  async (failure) => {
    vi.spyOn(Photo, "findOne")
      .mockReturnValueOnce(query(ready))
      .mockReturnValueOnce(query({ ...ready, status: "DELETING" }))
      .mockReturnValue(query({ ...ready, status: "DELETED" }));
    const change = vi
      .spyOn(Photo, "updateOne")
      .mockResolvedValue({ matchedCount: 1 } as never);
    if (failure === "storage")
      vi.mocked(deletePhotoObject).mockRejectedValueOnce(Error("offline"));
    else
      change
        .mockResolvedValueOnce({ matchedCount: 1 } as never)
        .mockRejectedValueOnce(Error("offline"));
    await expect(removeTeamPhoto("s", userId)).rejects.toThrow("offline");
    expect(change.mock.calls[0][1]).toEqual({ $set: { status: "DELETING" } });
    expect(change.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deletePhotoObject).mock.invocationCallOrder[0],
    );
    await removeTeamPhoto("s", userId);
    await removeTeamPhoto("s", userId);
    expect(deletePhotoObject).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenLastCalledWith(
      { _id: userId, weddingId: currentWeddingId, status: "DELETING" },
      { $set: { status: "DELETED" } },
    );
  },
);
it("scopes removal to current wedding and never deletes a missing object", async () => {
  const find = vi.spyOn(Photo, "findOne").mockReturnValue(query(null));
  await expect(removeTeamPhoto("s", userId)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(find).toHaveBeenCalledWith(
    expect.objectContaining({ weddingId: currentWeddingId, _id: userId }),
  );
  expect(deletePhotoObject).not.toHaveBeenCalled();
});
it("does not disclose a signed URL and rechecks membership on each read", async () => {
  vi.spyOn(Photo, "findOne").mockReturnValue(query(ready));
  expect(await downloadTeamPhoto("s", userId)).toEqual({
    url: `/api/photos/${userId}/media?download=1`,
  });
  vi.mocked(getPlanningWorkspace).mockRejectedValueOnce(
    new AppError("FORBIDDEN", "Removed", 403),
  );
  await expect(teamPhotoMedia("s", userId, true)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  expect(readPhotoObject).not.toHaveBeenCalled();
});
