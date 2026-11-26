import { beforeEach, expect, it, vi } from "vitest";
import { Wedding } from "@/modules/weddings/server/models";
import { lockPlanningWedding } from "@/modules/weddings/server/planning-write";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { getGuestLivestream, updateLivestream } from "./livestream.service";

const mocks = vi.hoisted(() => ({
  session: {},
  lean: vi.fn(),
  select: vi.fn(),
}));
vi.mock("@/modules/weddings/server/models", () => ({
  Wedding: { findOne: vi.fn(), updateOne: vi.fn() },
}));
vi.mock("@/modules/weddings/server/planning-write", () => ({
  lockPlanningWedding: vi.fn(),
}));
vi.mock("@/modules/weddings/server/workspace-access", () => ({
  getPlanningWorkspace: vi.fn(),
}));
vi.mock("@/modules/weddings/server/storage", () => ({
  ensureWeddingStorage: async () => ({
    connection: {
      transaction: (operation: (session: object) => unknown) =>
        operation(mocks.session),
    },
  }),
}));

const weddingId = "a".repeat(24);
const token = "b".repeat(43);
const youtubeUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const actor = {
  user: { id: "user", name: "Ananya", email: "ananya@example.com" },
  wedding: { id: weddingId, role: "MANAGER" },
} as Awaited<ReturnType<typeof getPlanningWorkspace>>;

beforeEach(() => {
  mocks.lean.mockReset();
  vi.mocked(getPlanningWorkspace).mockResolvedValue(actor);
  mocks.select.mockReturnValue({ lean: mocks.lean });
  vi.mocked(Wedding.findOne).mockReturnValue({
    select: mocks.select,
    session: () => ({ select: mocks.select }),
  } as never);
});

it("rejects an update from a tab opened for a different wedding", async () => {
  await expect(
    updateLivestream("session-token", {
      expectedWeddingId: "c".repeat(24),
      youtubeUrl,
    }),
  ).rejects.toMatchObject({ status: 409 });
  expect(Wedding.updateOne).not.toHaveBeenCalled();
});

it("requires a saved video when a member enables guest viewing", async () => {
  mocks.lean.mockResolvedValueOnce({ livestream: null });
  await expect(
    updateLivestream("session-token", {
      expectedWeddingId: weddingId,
      isEnabled: true,
    }),
  ).rejects.toMatchObject({ status: 400 });
  expect(lockPlanningWedding).toHaveBeenCalledWith(
    { userId: "user", weddingId },
    mocks.session,
  );
  expect(Wedding.updateOne).not.toHaveBeenCalled();
});

it("reuses the guest link when viewing is re-enabled", async () => {
  mocks.lean.mockResolvedValueOnce({
    livestream: { youtubeUrl, token, isEnabled: false },
  });
  const result = await updateLivestream("session-token", {
    expectedWeddingId: weddingId,
    isEnabled: true,
  });
  expect(result).toMatchObject({ isEnabled: true, youtubeUrl });
  expect(result.guestUrl).toMatch(new RegExp(`/live/${token}$`));
  expect(Wedding.updateOne).toHaveBeenCalledWith(
    { _id: weddingId, deletedAt: null },
    {
      $set: {
        "livestream.youtubeUrl": youtubeUrl,
        "livestream.isEnabled": true,
        "livestream.token": token,
      },
    },
    { session: mocks.session, runValidators: true },
  );
});

it("removing the video disables guest viewing and retains the share token", async () => {
  mocks.lean.mockResolvedValueOnce({
    livestream: { youtubeUrl, token, isEnabled: true },
  });
  await expect(
    updateLivestream("session-token", {
      expectedWeddingId: weddingId,
      youtubeUrl: null,
    }),
  ).resolves.toEqual({ isEnabled: false, youtubeUrl: null, guestUrl: null });
  expect(Wedding.updateOne).toHaveBeenCalledWith(
    expect.anything(),
    {
      $set: {
        "livestream.youtubeUrl": null,
        "livestream.isEnabled": false,
        "livestream.token": token,
      },
    },
    expect.anything(),
  );
});

it("only resolves guest details for an enabled, non-archived wedding and a valid token", async () => {
  await expect(getGuestLivestream("bad-token")).resolves.toBeNull();
  expect(Wedding.findOne).not.toHaveBeenCalled();
  mocks.lean.mockResolvedValueOnce(null).mockResolvedValueOnce({
    brideName: "Ananya",
    groomName: "Kabir",
    weddingDate: "2026-12-20",
    livestream: { youtubeUrl },
  });
  await expect(getGuestLivestream(token)).resolves.toBeNull();
  await expect(getGuestLivestream(token)).resolves.toEqual({
    name: "Ananya & Kabir",
    date: "2026-12-20",
    videoId: "dQw4w9WgXcQ",
  });
  expect(Wedding.findOne).toHaveBeenLastCalledWith({
    deletedAt: null,
    "livestream.token": token,
    "livestream.isEnabled": true,
  });
});
