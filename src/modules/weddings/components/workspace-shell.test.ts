import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WorkspaceShell } from "./workspace-shell";

it("places the active Notifications link beside Home in the shared header only", () => {
  const html = renderToStaticMarkup(
    WorkspaceShell({
      wedding: {
        id: "a".repeat(24),
        brideName: "Ananya",
        groomName: "Rohan",
        weddingDate: "2027-02-14",
        timeZone: "Asia/Kolkata",
        location: { formattedAddress: "Jaipur" },
        website: { slug: "our-wedding" },
        role: "ADMIN",
        isCreator: true,
      },
      userName: "Ananya",
      activeSection: "notifications",
      children: "Needs attention",
    }),
  );

  expect(html.match(/href="\/app\/notifications"/g)).toHaveLength(1);
  expect(html).toMatch(
    /<nav[^>]*aria-label="Quick navigation"[^>]*><a[^>]*href="\/"[^>]*>Home<\/a><a[^>]*aria-label="Notifications"[^>]*aria-current="page"[^>]*href="\/app\/notifications"/,
  );
});
