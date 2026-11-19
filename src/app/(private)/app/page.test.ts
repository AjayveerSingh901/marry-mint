import { beforeEach, expect, it, vi } from "vitest";
import { getDashboardView } from "@/modules/weddings/server/dashboard.service";
import DashboardPage from "./page";
import { AppError } from "@/server/http/errors";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "session-token" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("@/modules/weddings/server/dashboard.service", () => ({
  getDashboardView: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

it("requires authentication before rendering the dashboard", async () => {
  vi.mocked(getDashboardView).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Please sign in.", 401),
  );
  await expect(DashboardPage()).rejects.toThrow("redirect:/login");
});

it("sends accounts without a wedding to creation", async () => {
  vi.mocked(getDashboardView).mockRejectedValue(
    new AppError("NO_WEDDING", "Create a wedding.", 409),
  );
  await expect(DashboardPage()).rejects.toThrow("redirect:/app/wedding/new");
});

it("renders the wedding and name resolved from the session", async () => {
  const wedding = { id: "current-wedding" };
  vi.mocked(getDashboardView).mockResolvedValue({
    user: { name: "Ananya" },
    wedding,
    upcomingEvents: [],
  } as never);
  const result = await DashboardPage();
  expect(getDashboardView).toHaveBeenCalledWith("session-token");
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
