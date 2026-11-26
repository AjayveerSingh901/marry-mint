import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TeamGallery } from "./team-gallery";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const weddingId = "a".repeat(24);
const eventId = "b".repeat(24);

function renderGallery(creator: boolean, driveConfigured: boolean) {
  return renderToStaticMarkup(
    createElement(TeamGallery, {
      weddingId,
      creator,
      reviewer: creator,
      settings: {
        guestUploadsEnabled: false,
        guestViewingEnabled: false,
        guestDownloadsEnabled: false,
        guestUploadUrl: null,
        storageReady: true,
        driveStatus: "disconnected",
        driveConfigured,
      },
      events: [],
      photos: [],
      total: 0,
      filter: eventId,
      moderation: "PENDING",
      nextCursor: null,
    }),
  );
}

it("keeps the creator's review filters inside the Drive card during setup", () => {
  const html = renderGallery(true, false);
  const card = html.match(
    /<section[^>]*aria-labelledby="drive-title".*?<\/section>/,
  )?.[0];
  expect(card).toMatch(
    /<button[^>]*disabled="">Connect Google Drive<\/button>/,
  );
  expect(card).toContain("Google Drive setup is required");
  expect(card).toContain("Filter photos by review status");
  expect(card).toContain(`eventId=${eventId}&amp;moderation=PENDING`);
  expect(card).toContain('aria-current="page">Pending review');
});

it("links the creator to Drive authorization when configured", () => {
  const html = renderGallery(true, true);
  expect(html).toContain(
    `href="/api/gallery/drive/connect?weddingId=${weddingId}">Connect Google Drive`,
  );
});

it("keeps review filters accessible to team members without Drive controls", () => {
  const html = renderGallery(false, true);
  expect(html).toContain("Filter photos by review status");
  expect(html).not.toContain("Connect Google Drive");
});
