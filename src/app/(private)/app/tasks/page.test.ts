import { beforeEach, expect, it, vi } from "vitest";
import { AppError } from "@/server/http/errors";
import {
  getTaskFormView,
  getTasksView,
} from "@/modules/tasks/server/task.service";
import TasksPage from "./page";
import NewTaskPage from "./new/page";
import EditTaskPage from "./[taskId]/edit/page";
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "token" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));
vi.mock("@/modules/tasks/server/task.service", () => ({
  getTaskFormView: vi.fn(),
  getTasksView: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
it("recovers from invalid browser filters without an application error", async () => {
  vi.mocked(getTasksView).mockRejectedValue(
    new AppError("VALIDATION_ERROR", "Invalid filter.", 400),
  );
  await expect(
    TasksPage({ searchParams: Promise.resolve({ status: "bad" }) }),
  ).rejects.toThrow("redirect:/app/tasks");
});
it("guards direct list and creation visits", async () => {
  vi.mocked(getTasksView).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Sign in.", 401),
  );
  await expect(
    TasksPage({ searchParams: Promise.resolve({}) }),
  ).rejects.toThrow("redirect:/login");
  vi.mocked(getTaskFormView).mockRejectedValue(
    new AppError("NO_WEDDING", "Create wedding.", 409),
  );
  await expect(NewTaskPage()).rejects.toThrow("redirect:/app/wedding/new");
});
it("renders unavailable or cross-wedding tasks as not found", async () => {
  vi.mocked(getTaskFormView).mockRejectedValue(
    new AppError("NOT_FOUND", "Task not found.", 404),
  );
  await expect(
    EditTaskPage({ params: Promise.resolve({ taskId: "other" }) }),
  ).rejects.toThrow("not-found");
});
it("forwards filters and uses the service-resolved tenant for the workspace", async () => {
  vi.mocked(getTasksView).mockResolvedValue({
    user: { name: "Priya" },
    wedding: { id: "wedding-a", timeZone: "Asia/Kolkata" },
    tasks: [],
    counts: {},
    pagination: {},
    filters: {},
  } as never);
  const result = await TasksPage({
    searchParams: Promise.resolve({ status: "TODO" }),
  });
  expect(getTasksView).toHaveBeenCalledWith("token", { status: "TODO" });
  expect(result.props).toMatchObject({
    activeSection: "tasks",
    wedding: { id: "wedding-a" },
  });
});
