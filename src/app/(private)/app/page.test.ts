import { beforeEach, expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import DashboardPage from "./page";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "session-token" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

it("requires authentication before rendering the dashboard", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValue(null);
  await expect(DashboardPage()).rejects.toThrow("redirect:/login");
});

it("sends accounts without a wedding to creation", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValue({
    user: { name: "Ananya" },
    wedding: null,
  } as never);
  await expect(DashboardPage()).rejects.toThrow("redirect:/app/wedding/new");
});

it("renders the wedding and name resolved from the session", async () => {
  const wedding = { id: "current-wedding" };
  vi.mocked(getWeddingWorkspace).mockResolvedValue({
    user: { name: "Ananya" },
    wedding,
  } as never);
  const result = await DashboardPage();
  expect(getWeddingWorkspace).toHaveBeenCalledWith("session-token");
  expect(result.props).toMatchObject({
    wedding,
    userName: "Ananya",
    activeSection: "dashboard",
  });
  expect(result.props.children.props).toMatchObject({
    wedding,
    userName: "Ananya",
  });
});
