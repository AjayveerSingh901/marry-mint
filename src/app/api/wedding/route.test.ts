import { beforeEach, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import {
  createWedding,
  deleteWedding,
  updateWedding,
} from "@/modules/weddings/server/wedding.service";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";
import { POST, PATCH, DELETE } from "./route";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  createWedding: vi.fn(),
  deleteWedding: vi.fn(),
  updateWedding: vi.fn(),
}));
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(cookies).mockResolvedValue({
    get: () => ({ value: "session-token" }),
  } as never);
});
function request(origin = env.appUrl, method = "POST") {
  return new Request(`${env.appUrl}/api/wedding`, {
    method,
    headers: {
      origin,
      host: new URL(env.appUrl).host,
      "content-type": "application/json",
    },
    body: JSON.stringify({ brideName: "Ananya" }),
  });
}
it("adapts the authenticated creation result without caching", async () => {
  vi.mocked(createWedding).mockResolvedValue({
    id: "wedding",
    brideName: "Ananya",
    groomName: "Rohan",
    weddingDate: "2027-02-14",
    website: { slug: "slug" },
  });
  const response = await POST(request());
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(createWedding).toHaveBeenCalledWith("session-token", {
    brideName: "Ananya",
  });
});

it("deletes through the session-aware service without caching", async () => {
  vi.mocked(deleteWedding).mockResolvedValue({ deleted: true });
  const response = await DELETE(request(env.appUrl, "DELETE"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(deleteWedding).toHaveBeenCalledWith("session-token", {
    brideName: "Ananya",
  });
});
it("rejects cross-origin deletion and preserves administrator errors", async () => {
  expect(
    (await DELETE(request("https://other.invalid", "DELETE"))).status,
  ).toBe(403);
  expect(deleteWedding).not.toHaveBeenCalled();
  vi.mocked(deleteWedding).mockRejectedValue(
    new AppError("FORBIDDEN", "Only an admin can delete the wedding.", 403),
  );
  expect((await DELETE(request(env.appUrl, "DELETE"))).status).toBe(403);
});

it("updates through the session-aware service with no caching", async () => {
  vi.mocked(updateWedding).mockResolvedValue({ id: "own-wedding" });
  const response = await PATCH(request(env.appUrl, "PATCH"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(updateWedding).toHaveBeenCalledWith("session-token", {
    brideName: "Ananya",
  });
});

it("returns a conflict for an edit targeting a replaced wedding", async () => {
  vi.mocked(updateWedding).mockRejectedValue(
    new AppError(
      "WEDDING_CHANGED",
      "Your wedding has changed. Reopen the edit page before saving.",
      409,
    ),
  );
  const response = await PATCH(request(env.appUrl, "PATCH"));
  expect(response.status).toBe(409);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toMatchObject({
    error: { code: "WEDDING_CHANGED" },
  });
});
it("rejects cross-origin edits and redacts unexpected update errors", async () => {
  expect((await PATCH(request("https://other.invalid", "PATCH"))).status).toBe(
    403,
  );
  expect(updateWedding).not.toHaveBeenCalled();
  vi.mocked(updateWedding).mockRejectedValue(
    new Error("private database detail"),
  );
  const response = await PATCH(request(env.appUrl, "PATCH"));
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("private database detail");
});
it("rejects a cross-origin mutation before invoking the wedding service", async () => {
  expect((await POST(request("https://other.invalid"))).status).toBe(403);
  expect(createWedding).not.toHaveBeenCalled();
});
it("preserves membership conflicts and redacts database errors", async () => {
  vi.mocked(createWedding).mockRejectedValueOnce(
    new AppError("ALREADY_HAS_WEDDING", "Already joined.", 409),
  );
  expect((await POST(request())).status).toBe(409);
  vi.mocked(createWedding).mockRejectedValueOnce(
    new Error("private database URI"),
  );
  const response = await POST(request());
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("private");
});
