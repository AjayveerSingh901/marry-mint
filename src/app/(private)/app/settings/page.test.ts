import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { WeddingDetails } from "@/modules/weddings/contracts";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import SettingsPage from "./page";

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
vi.mock("@/modules/weddings/components/workspace-shell", () => ({
  WorkspaceShell: ({ children }: { children: ReactNode }) => children,
}));

it("redirects signed-out visitors and users without a wedding", async () => {
  vi.mocked(getWeddingWorkspace)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({
      user: { id: "user-1", name: "Ananya", email: "ananya@example.com" },
      wedding: null,
    });

  await expect(SettingsPage()).rejects.toThrow("redirect:/login");
  await expect(SettingsPage()).rejects.toThrow("redirect:/app/wedding/new");
  expect(getWeddingWorkspace).toHaveBeenLastCalledWith("session-token");
});

it.each(["ADMIN", "MANAGER"] as const)(
  "shows saved details and only offers wedding edits to Admins (%s)",
  async (role) => {
    vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
      user: { id: "user-1", name: "Ananya", email: "ananya@example.com" },
      wedding: {
        brideName: "Ananya",
        groomName: "Kabir",
        weddingDate: "2026-12-20",
        location: { formattedAddress: "Jaipur, Rajasthan" },
        role,
      } as WeddingDetails,
    });

    const page = await SettingsPage();
    const html = renderToStaticMarkup(page);
    expect(page.props.activeSection).toBe("settings");
    expect(html).toContain("Jaipur, Rajasthan");
    expect(html).toContain('dateTime="2026-12-20"');
    expect(html).toContain('href="/app/wedding-team"');
    expect(html).toContain('href="/app/gallery"');
    expect(html.includes('href="/app/wedding/edit"')).toBe(role === "ADMIN");
  },
);
