import { beforeEach, expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import { workspaceSections } from "@/modules/weddings/components/workspace-navigation";
import PlanningSectionPage from "./page";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "session-token" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));
vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());
const props = (section: string) => ({ params: Promise.resolve({ section }) });

it("rejects unknown destinations without loading wedding data", async () => {
  await expect(PlanningSectionPage(props("unknown"))).rejects.toThrow(
    "not-found",
  );
  expect(getWeddingWorkspace).not.toHaveBeenCalled();
});

it("requires a current session and wedding on direct section visits", async () => {
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce(null);
  await expect(PlanningSectionPage(props("wedding-website"))).rejects.toThrow(
    "redirect:/login",
  );
  vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
    user: { name: "Ananya" },
    wedding: null,
  } as never);
  await expect(PlanningSectionPage(props("wedding-website"))).rejects.toThrow(
    "redirect:/app/wedding/new",
  );
});

it.each(
  workspaceSections.filter(
    (item) =>
      item.slug !== "dashboard" &&
      item.slug !== "events" &&
      item.slug !== "tasks" &&
      item.slug !== "expenses" &&
      item.slug !== "vendors" &&
      item.slug !== "gallery" &&
      item.slug !== "settings" &&
      item.slug !== "live-wedding" &&
      item.slug !== "notifications" &&
      item.slug !== "guests" &&
      item.slug !== "wedding-team" &&
      item.slug !== "invitations-rsvp",
  ),
)(
  "opens the authorized $label destination with its active navigation",
  async ({ slug }) => {
    const wedding = { id: "current-wedding" };
    vi.mocked(getWeddingWorkspace).mockResolvedValue({
      user: { name: "Ananya" },
      wedding,
    } as never);
    const result = await PlanningSectionPage(props(slug));
    expect(getWeddingWorkspace).toHaveBeenCalledWith("session-token");
    expect(result.props).toMatchObject({
      wedding,
      userName: "Ananya",
      activeSection: slug,
    });
  },
);
