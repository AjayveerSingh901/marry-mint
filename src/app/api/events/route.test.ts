import { beforeEach, expect, it, vi } from "vitest";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import {
  archiveEvent,
  createEvent,
  getEvent,
  listEvents,
  updateEvent,
} from "@/modules/events/server/event.service";
import { GET, POST } from "./route";
import { DELETE, GET as GET_ONE, PATCH } from "./[eventId]/route";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "token" }) })),
}));
vi.mock("@/modules/events/server/event.service", () => ({
  archiveEvent: vi.fn(),
  createEvent: vi.fn(),
  getEvent: vi.fn(),
  listEvents: vi.fn(),
  updateEvent: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
const context = { params: Promise.resolve({ eventId: "a".repeat(24) }) };
function request(method: string, origin = env.appUrl, body = "{}") {
  return new Request(`${env.appUrl}/api/events`, {
    method,
    headers: {
      host: new URL(env.appUrl).host,
      origin,
      "content-type": "application/json",
    },
    ...(method !== "GET" ? { body } : {}),
  });
}

it("lists authenticated events with validated query input and no caching", async () => {
  vi.mocked(listEvents).mockResolvedValue([]);
  const response = await GET(
    new Request(`${env.appUrl}/api/events?includeArchived=true`),
  );
  expect(listEvents).toHaveBeenCalledWith("token", { includeArchived: "true" });
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ data: [] });
});
it("creates an event through the service and returns 201", async () => {
  vi.mocked(createEvent).mockResolvedValue({ id: "event" } as never);
  const response = await POST(
    request("POST", env.appUrl, '{"name":"Sangeet"}'),
  );
  expect(response.status).toBe(201);
  expect(createEvent).toHaveBeenCalledWith("token", { name: "Sangeet" });
});
it("reads and edits through the session-aware service", async () => {
  vi.mocked(getEvent).mockResolvedValue({ id: "event" } as never);
  expect((await GET_ONE(request("GET"), context)).status).toBe(200);
  expect(getEvent).toHaveBeenCalledWith("token", "a".repeat(24));
  vi.mocked(updateEvent).mockResolvedValue({ id: "event" } as never);
  expect((await PATCH(request("PATCH"), context)).status).toBe(200);
  expect(updateEvent).toHaveBeenCalledWith("token", "a".repeat(24), {});
});
it("archives through the service with the documented success response", async () => {
  vi.mocked(archiveEvent).mockResolvedValue({ success: true });
  const response = await DELETE(request("DELETE"), context);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ success: true });
});
it("blocks cross-origin mutations before the service executes", async () => {
  expect((await POST(request("POST", "https://other.invalid"))).status).toBe(
    403,
  );
  expect(
    (await PATCH(request("PATCH", "https://other.invalid"), context)).status,
  ).toBe(403);
  expect(
    (await DELETE(request("DELETE", "https://other.invalid"), context)).status,
  ).toBe(403);
  expect(createEvent).not.toHaveBeenCalled();
  expect(updateEvent).not.toHaveBeenCalled();
  expect(archiveEvent).not.toHaveBeenCalled();
});
it("bounds event JSON bodies before service execution", async () => {
  expect(
    (await POST(request("POST", env.appUrl, "x".repeat(32 * 1024 + 1)))).status,
  ).toBe(413);
  expect(createEvent).not.toHaveBeenCalled();
});
it("preserves expected authorization/conflict errors and redacts unknown failures", async () => {
  vi.mocked(listEvents).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Please sign in.", 401),
  );
  expect((await GET(request("GET"))).status).toBe(401);
  vi.mocked(updateEvent).mockRejectedValue(
    new AppError("CONFLICT", "Reload the event.", 409),
  );
  expect((await PATCH(request("PATCH"), context)).status).toBe(409);
  vi.mocked(createEvent).mockRejectedValue(
    new Error("private database connection string"),
  );
  const response = await POST(request("POST"));
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("private database");
});
