import { beforeEach, describe, expect, it, vi } from "vitest";
import { Wedding, WeddingMembership } from "./models";
import { ensureWeddingStorage } from "./storage";
import {
  deleteWeddingForUser,
  findWeddingForUser,
  persistWedding,
  updateWeddingForUser,
} from "./wedding.repository";

vi.mock("./models", () => ({
  Wedding: { create: vi.fn(), findOne: vi.fn(), findOneAndUpdate: vi.fn() },
  WeddingMembership: { create: vi.fn(), findOne: vi.fn(), deleteMany: vi.fn() },
}));
vi.mock("./storage", () => ({ ensureWeddingStorage: vi.fn() }));
const session = { transaction: "session" };
const transaction = vi.fn(async (work: (value: unknown) => Promise<unknown>) =>
  work(session),
);
const input = {
  brideName: "Ananya",
  groomName: "Rohan",
  weddingDate: "2027-02-14",
  timeZone: "Asia/Kolkata",
  location: { formattedAddress: "Udaipur" },
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(Wedding.create).mockReset();
  vi.mocked(WeddingMembership.create).mockReset();
  vi.mocked(ensureWeddingStorage).mockResolvedValue({
    connection: { transaction },
  } as never);
});

describe("wedding updates", () => {
  it("rejects an old Admin edit of wedding A after membership moves to wedding B", async () => {
    const oldWeddingId = "a".repeat(24);
    const replacementWeddingId = "b".repeat(24);
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi
        .fn()
        .mockResolvedValue({ weddingId: replacementWeddingId, role: "ADMIN" }),
    } as never);
    await expect(
      updateWeddingForUser("signed-in-user", {
        expectedWeddingId: oldWeddingId,
        brideName: "Wedding A bride",
        groomName: "Wedding A groom",
      }),
    ).rejects.toMatchObject({ code: "WEDDING_CHANGED", status: 409 });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("allows Admin edits and preserves existing location metadata and slug", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi
        .fn()
        .mockResolvedValue({ weddingId: "own-wedding", role: "ADMIN" }),
    } as never);
    vi.mocked(Wedding.findOneAndUpdate).mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ _id: "own-wedding" }),
      }),
    } as never);
    expect(
      await updateWeddingForUser("signed-in-user", {
        expectedWeddingId: "own-wedding",
        brideName: "Updated",
        location: { formattedAddress: "Jaipur" },
        description: "",
      }),
    ).toEqual({ id: "own-wedding" });
    expect(WeddingMembership.findOne).toHaveBeenCalledWith(
      { userId: "signed-in-user" },
      null,
      { session },
    );
    expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: "own-wedding", deletedAt: null },
      {
        $set: {
          brideName: "Updated",
          "location.formattedAddress": "Jaipur",
          description: "",
        },
      },
      { session, returnDocument: "after", runValidators: true },
    );
  });
  it("blocks a Manager with a current membership before the wedding write", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi
        .fn()
        .mockResolvedValue({ weddingId: "own-wedding", role: "MANAGER" }),
    } as never);
    await expect(
      updateWeddingForUser("manager", {
        expectedWeddingId: "own-wedding",
        title: "Changed",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("blocks removed memberships before updating any wedding", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    } as never);
    await expect(
      updateWeddingForUser("removed-user", {
        expectedWeddingId: "own-wedding",
        title: "Changed",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("returns NOT_FOUND for a deleted wedding instead of recreating it", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi.fn().mockResolvedValue({ weddingId: "deleted", role: "ADMIN" }),
    } as never);
    vi.mocked(Wedding.findOneAndUpdate).mockReturnValue({
      select: vi
        .fn()
        .mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    } as never);
    await expect(
      updateWeddingForUser("user", {
        expectedWeddingId: "deleted",
        title: "Changed",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
describe("wedding persistence", () => {
  it("creates wedding and ADMIN membership in the same transaction and excludes the token from output", async () => {
    const data = await persistWedding("user", input);
    expect(Wedding.create).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          createdByUserId: "user",
          gallery: {
            token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
            isEnabled: false,
            guestUploadsEnabled: false,
          },
        }),
      ],
      { session },
    );
    expect(WeddingMembership.create).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          userId: "user",
          role: "ADMIN",
          weddingId: expect.anything(),
        }),
      ],
      { session },
    );
    expect(data.website.slug).toBe("ananya-rohan-14022027");
    expect(data).not.toHaveProperty("gallery");
  });
  it("throws membership failures out of the transaction for rollback and maps concurrent membership conflicts", async () => {
    vi.mocked(WeddingMembership.create).mockRejectedValueOnce({
      code: 11000,
      keyPattern: { userId: 1 },
    });
    await expect(persistWedding("user", input)).rejects.toMatchObject({
      code: "ALREADY_HAS_WEDDING",
    });
    expect(transaction).toHaveBeenCalledTimes(1);
  });
  it("retries a conflicting public slug with a unique suffix", async () => {
    vi.mocked(Wedding.create).mockRejectedValueOnce({
      code: 11000,
      keyPattern: { "website.slug": 1 },
    });
    const data = await persistWedding("user", input);
    expect(data.website.slug).toMatch(/^ananya-rohan-14022027-[a-f0-9]{24}$/);
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(WeddingMembership.create).toHaveBeenCalledTimes(1);
  });
  it("scopes the wedding lookup to the server-resolved membership and excludes sharing secrets", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi
        .fn()
        .mockResolvedValue({ weddingId: "own-wedding", role: "ADMIN" }),
    } as never);
    const select = vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: "own-wedding",
        ...input,
        weddingTime: "18:30",
        website: { slug: "public-slug" },
        gallery: { token: "private" },
      }),
    });
    vi.mocked(Wedding.findOne).mockReturnValue({ select } as never);
    const wedding = await findWeddingForUser("user");
    expect(wedding?.weddingTime).toBe("18:30");
    expect(WeddingMembership.findOne).toHaveBeenCalledWith({ userId: "user" });
    expect(Wedding.findOne).toHaveBeenCalledWith({
      _id: "own-wedding",
      deletedAt: null,
    });
    expect(select).toHaveBeenCalledWith(expect.not.stringContaining("gallery"));
    expect(JSON.stringify(wedding)).not.toContain("private");
  });
  it("returns NOT_FOUND for an unavailable wedding", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi.fn().mockResolvedValue({ weddingId: "deleted" }),
    } as never);
    vi.mocked(Wedding.findOne).mockReturnValue({
      select: vi
        .fn()
        .mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    } as never);
    await expect(findWeddingForUser("user")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("persists a manually entered time with the wedding", async () => {
    await persistWedding("user", { ...input, weddingTime: "18:30" });
    expect(Wedding.create).toHaveBeenCalledWith(
      [expect.objectContaining({ weddingTime: "18:30" })],
      { session },
    );
  });

  it("can clear a saved wedding time", async () => {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      lean: vi
        .fn()
        .mockResolvedValue({ weddingId: "own-wedding", role: "ADMIN" }),
    } as never);
    vi.mocked(Wedding.findOneAndUpdate).mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ _id: "own-wedding" }),
      }),
    } as never);
    await updateWeddingForUser("user", {
      expectedWeddingId: "own-wedding",
      weddingTime: "",
    });
    expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: "own-wedding", deletedAt: null },
      { $set: { weddingTime: "" } },
      { session, returnDocument: "after", runValidators: true },
    );
  });
});

describe("wedding deletion", () => {
  const id = "a".repeat(24);
  function creator(userId: string | null) {
    vi.mocked(Wedding.findOne).mockReturnValue({
      session: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi
            .fn()
            .mockResolvedValue(userId ? { createdByUserId: userId } : null),
        }),
      }),
    } as never);
  }
  function membership(value: unknown) {
    vi.mocked(WeddingMembership.findOne).mockReturnValue({
      session: vi
        .fn()
        .mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
    } as never);
  }
  function archive(value: unknown) {
    vi.mocked(Wedding.findOneAndUpdate).mockReturnValue({
      select: vi
        .fn()
        .mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
    } as never);
  }
  it("archives the current wedding and removes memberships in one transaction", async () => {
    membership({ weddingId: id, role: "ADMIN" });
    creator("user");
    archive({ _id: id });
    await expect(deleteWeddingForUser("user", id)).resolves.toEqual({
      deleted: true,
    });
    expect(WeddingMembership.findOne).toHaveBeenCalledWith({ userId: "user" });
    expect(Wedding.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, deletedAt: null, createdByUserId: "user" },
      {
        $set: {
          deletedAt: expect.any(Date),
          "website.isPublished": false,
          "gallery.isEnabled": false,
          "gallery.guestUploadsEnabled": false,
        },
      },
      { session, returnDocument: "after" },
    );
    expect(WeddingMembership.deleteMany).toHaveBeenCalledWith(
      { weddingId: id },
      { session },
    );
  });
  it("rejects a manager before changing any data", async () => {
    membership({ weddingId: id, role: "MANAGER" });
    await expect(deleteWeddingForUser("user", id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
    expect(WeddingMembership.deleteMany).not.toHaveBeenCalled();
  });
  it("rejects another Admin without archiving or removing memberships", async () => {
    membership({ weddingId: id, role: "ADMIN" });
    creator("original-admin");
    await expect(
      deleteWeddingForUser("invited-admin", id),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
    expect(WeddingMembership.deleteMany).not.toHaveBeenCalled();
  });
  it("prevents an old confirmation from deleting a replacement wedding", async () => {
    membership({ weddingId: "b".repeat(24), role: "ADMIN" });
    await expect(deleteWeddingForUser("user", id)).rejects.toMatchObject({
      code: "WEDDING_CHANGED",
    });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("accepts a retry after membership removal without changing another tenant", async () => {
    membership(null);
    await expect(deleteWeddingForUser("user", id)).resolves.toEqual({
      deleted: true,
    });
    expect(Wedding.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it("does not remove memberships if the wedding is unavailable", async () => {
    membership({ weddingId: id, role: "ADMIN" });
    creator(null);
    archive(null);
    await expect(deleteWeddingForUser("user", id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(WeddingMembership.deleteMany).not.toHaveBeenCalled();
  });
  it("propagates membership removal failures out of the transaction", async () => {
    membership({ weddingId: id, role: "ADMIN" });
    creator("user");
    archive({ _id: id });
    vi.mocked(WeddingMembership.deleteMany).mockRejectedValueOnce(
      new Error("write failed"),
    );
    await expect(deleteWeddingForUser("user", id)).rejects.toThrow(
      "write failed",
    );
  });
});
