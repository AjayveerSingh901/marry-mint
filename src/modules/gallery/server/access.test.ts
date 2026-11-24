import { beforeEach, expect, it, vi } from "vitest";
import { Wedding } from "@/modules/weddings/server/models";
import { getGuestUploadWedding, lockGallery } from "./access";
import { ensureGalleryStorage } from "./storage";

vi.mock("./storage", () => ({ ensureGalleryStorage: vi.fn() }));

const token = "a".repeat(43);
const weddingId = "b".repeat(24);
const openLink = {
  "gallery.token": token,
  deletedAt: null,
  "gallery.isEnabled": true,
  "gallery.guestUploadsEnabled": true,
};
const query = (value: unknown) =>
  ({ select: () => ({ lean: async () => value }) }) as never;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(ensureGalleryStorage).mockClear();
});

it("looks up an enabled gallery without projecting private team data", async () => {
  const find = vi.spyOn(Wedding, "findOne").mockReturnValue(
    query({
      _id: weddingId,
      brideName: "Ananya",
      groomName: "Kabir",
      gallery: { token },
    }),
  );
  await expect(getGuestUploadWedding(token)).resolves.toEqual({
    id: weddingId,
    name: "Ananya & Kabir",
  });
  expect(find).toHaveBeenCalledWith(openLink);
  find.mockReturnValueOnce(query(null));
  await expect(getGuestUploadWedding(token)).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
});

it("rejects malformed tokens before touching storage", async () => {
  await expect(getGuestUploadWedding("invalid")).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(ensureGalleryStorage).not.toHaveBeenCalled();
});

it("rechecks the guest link inside the write transaction", async () => {
  const update = vi
    .spyOn(Wedding, "findOneAndUpdate")
    .mockReturnValue(query(null));
  const session = {} as never;
  await expect(
    lockGallery({ kind: "GUEST", weddingId, token }, session),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(update).toHaveBeenCalledWith(
    { _id: weddingId, ...openLink },
    { $inc: { __v: 1 } },
    { session },
  );
});
