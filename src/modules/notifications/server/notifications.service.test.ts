import { expect, it, vi } from "vitest";
import { countPendingGuestPhotos } from "@/modules/gallery/server/gallery.service";
import { overdueTasksForWedding } from "@/modules/tasks/server/task.repository";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import { getNotificationsView } from "./notifications.service";

vi.mock("@/modules/gallery/server/gallery.service", () => ({
  countPendingGuestPhotos: vi.fn(),
}));
vi.mock("@/modules/tasks/server/task.repository", () => ({
  overdueTasksForWedding: vi.fn(),
}));
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));

const weddingId = "a".repeat(24);
const timeZone = "Asia/Kolkata";

it.each([
  ["ADMIN", 4],
  ["MANAGER", null],
] as const)(
  "loads only alerts available to %s for their wedding",
  async (role, count) => {
    vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
      user: { id: "user" },
      wedding: { id: weddingId, timeZone, role },
    } as never);
    vi.mocked(overdueTasksForWedding).mockResolvedValueOnce([]);
    vi.mocked(countPendingGuestPhotos).mockResolvedValue(4);

    await expect(getNotificationsView("session")).resolves.toMatchObject({
      tasks: [],
      pendingGuestPhotos: count,
    });
    expect(getWeddingWorkspace).toHaveBeenCalledWith("session");
    expect(overdueTasksForWedding).toHaveBeenCalledWith(weddingId, timeZone);
    if (role === "ADMIN") {
      expect(countPendingGuestPhotos).toHaveBeenCalledWith(weddingId);
    } else {
      expect(countPendingGuestPhotos).not.toHaveBeenCalled();
    }
  },
);

it("rejects signed-out visitors before querying tasks or photos", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce(null);
  await expect(getNotificationsView(undefined)).rejects.toMatchObject({
    code: "UNAUTHORIZED",
  });
  expect(overdueTasksForWedding).not.toHaveBeenCalled();
  expect(countPendingGuestPhotos).not.toHaveBeenCalled();
});
