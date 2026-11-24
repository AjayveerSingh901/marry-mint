import { beforeEach, expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "./wedding.service";
import { upcomingEventsForWedding } from "@/modules/events/server/event.repository";
import { upcomingTasksForWedding } from "@/modules/tasks/server/task.repository";
import { guestSummaryForWedding } from "@/modules/guests/server/guest.repository";
import { expenseSummaryForWedding } from "@/modules/expenses/server/expense.repository";
vi.mock("@/modules/expenses/server/expense.repository", () => ({
  expenseSummaryForWedding: vi.fn(async () => ({
    totalExpensePaise: 11500000,
    currency: "INR",
    byCategory: [],
  })),
}));
vi.mock("@/modules/guests/server/guest.repository", () => ({
  guestSummaryForWedding: vi.fn(async () => ({
    groups: 2,
    capacity: 5,
    confirmed: 3,
  })),
}));
import { getDashboardView } from "./dashboard.service";
vi.mock("./wedding.service", () => ({ getWeddingWorkspace: vi.fn() }));
vi.mock("@/modules/events/server/event.repository", () => ({
  upcomingEventsForWedding: vi.fn(async () => []),
}));
vi.mock("@/modules/tasks/server/task.repository", () => ({
  upcomingTasksForWedding: vi.fn(async () => []),
}));
beforeEach(() => vi.clearAllMocks());
it("resolves membership once and reads both panels for that same wedding", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValue({
    user: { id: "user" },
    wedding: { id: "wedding-a", role: "MANAGER" },
  } as never);
  const now = new Date();
  const result = await getDashboardView("token", now);
  expect(getWeddingWorkspace).toHaveBeenCalledTimes(1);
  expect(upcomingEventsForWedding).toHaveBeenCalledWith("wedding-a", now);
  expect(upcomingTasksForWedding).toHaveBeenCalledWith("wedding-a");
  expect(guestSummaryForWedding).toHaveBeenCalledWith("wedding-a");
  expect(expenseSummaryForWedding).toHaveBeenCalledWith("wedding-a");
  expect(result.expenseSummary.totalExpensePaise).toBe(11500000);
  expect(result.guestSummary).toEqual({ groups: 2, capacity: 5, confirmed: 3 });
  expect(result).toMatchObject({
    wedding: { id: "wedding-a" },
    upcomingEvents: [],
    upcomingTasks: [],
  });
});
it("does not read planning data for expired sessions", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValue(null);
  await expect(getDashboardView(undefined)).rejects.toMatchObject({
    code: "UNAUTHORIZED",
  });
  expect(upcomingEventsForWedding).not.toHaveBeenCalled();
  expect(upcomingTasksForWedding).not.toHaveBeenCalled();
  expect(guestSummaryForWedding).not.toHaveBeenCalled();
  expect(expenseSummaryForWedding).not.toHaveBeenCalled();
});
