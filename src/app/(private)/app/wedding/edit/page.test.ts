import { expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import EditWeddingPage from "./page";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "session" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));

it("redirects a Manager who opens the edit URL directly", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
    wedding: { role: "MANAGER" },
  } as never);
  await expect(EditWeddingPage()).rejects.toThrow("redirect:/app");
});
