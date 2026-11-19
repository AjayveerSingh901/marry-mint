import { beforeEach, expect, it, vi } from "vitest";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import {
  createTask,
  deleteTask,
  getTask,
  getTasksView,
  updateTask,
} from "@/modules/tasks/server/task.service";
import { GET, POST } from "./route";
import { DELETE, GET as GET_ONE, PATCH } from "./[taskId]/route";
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "token" }) })),
}));
vi.mock("@/modules/tasks/server/task.service", () => ({
  createTask: vi.fn(),
  deleteTask: vi.fn(),
  getTask: vi.fn(),
  getTasksView: vi.fn(),
  updateTask: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
const context = { params: Promise.resolve({ taskId: "b".repeat(24) }) };
function request(method: string, origin = env.appUrl, body = "{}") {
  return new Request(`${env.appUrl}/api/tasks`, {
    method,
    headers: {
      host: new URL(env.appUrl).host,
      origin,
      "content-type": "application/json",
    },
    ...(method === "GET" ? {} : { body }),
  });
}
it("returns paginated task data without exposing server workspace/session context", async () => {
  vi.mocked(getTasksView).mockResolvedValue({
    tasks: [],
    counts: { all: 0 },
    pagination: { total: 0 },
    user: { id: "private" },
    wedding: { id: "private" },
  } as never);
  const response = await GET(
    new Request(`${env.appUrl}/api/tasks?status=TODO&page=2`),
  );
  expect(getTasksView).toHaveBeenCalledWith("token", {
    status: "TODO",
    page: "2",
  });
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({
    data: [],
    counts: { all: 0 },
    pagination: { total: 0 },
  });
});
it("creates with 201 and forwards authenticated reads and edits", async () => {
  expect((await POST(request("POST"))).status).toBe(201);
  expect(createTask).toHaveBeenCalledWith("token", {});
  expect((await GET_ONE(request("GET"), context)).status).toBe(200);
  expect(getTask).toHaveBeenCalledWith("token", "b".repeat(24));
  expect((await PATCH(request("PATCH"), context)).status).toBe(200);
  expect(updateTask).toHaveBeenCalledWith("token", "b".repeat(24), {});
});
it("requires same-origin requests for every mutation", async () => {
  expect((await POST(request("POST", "https://other.invalid"))).status).toBe(
    403,
  );
  expect(
    (await PATCH(request("PATCH", "https://other.invalid"), context)).status,
  ).toBe(403);
  expect(
    (await DELETE(request("DELETE", "https://other.invalid"), context)).status,
  ).toBe(403);
  expect(createTask).not.toHaveBeenCalled();
  expect(updateTask).not.toHaveBeenCalled();
  expect(deleteTask).not.toHaveBeenCalled();
});
it("bounds and validates JSON before mutation services", async () => {
  expect(
    (await POST(request("POST", env.appUrl, "x".repeat(16385)))).status,
  ).toBe(413);
  expect(
    (await PATCH(request("PATCH", env.appUrl, "not json"), context)).status,
  ).toBe(400);
  expect(createTask).not.toHaveBeenCalled();
  expect(updateTask).not.toHaveBeenCalled();
});
it("returns the documented delete response without caching", async () => {
  const response = await DELETE(
    request(
      "DELETE",
      env.appUrl,
      '{"confirmation":"DELETE","expectedVersion":2}',
    ),
    context,
  );
  expect(deleteTask).toHaveBeenCalledWith("token", "b".repeat(24), {
    confirmation: "DELETE",
    expectedVersion: 2,
  });
  expect(await response.json()).toEqual({ success: true });
  expect(response.headers.get("cache-control")).toBe("no-store");
});
it("preserves expected authorization/conflict codes and redacts provider failures", async () => {
  vi.mocked(getTasksView).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Sign in.", 401),
  );
  expect((await GET(request("GET"))).status).toBe(401);
  vi.mocked(updateTask).mockRejectedValue(
    new AppError("CONFLICT", "Reload.", 409),
  );
  expect((await PATCH(request("PATCH"), context)).status).toBe(409);
  vi.mocked(createTask).mockRejectedValue(
    new Error("mongodb private connection"),
  );
  const response = await POST(request("POST"));
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("mongodb");
});
