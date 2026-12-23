import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TeamGallery } from "./team-gallery";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const weddingId = "a".repeat(24);
const eventId = "b".repeat(24);

function renderGallery(
  creator: boolean,
  moderation: "PENDING" | "REJECTED" | "APPROVED" = "PENDING",
) {
  return renderToStaticMarkup(
    createElement(TeamGallery, {
      weddingId,
      creator,
      usage: {
        bytes: 600_000_000,
        reserved: 100_000_000,
        available: 400_000_000,
      },
      removals: [],
      reviewer: creator,
      settings: {
        guestUploadsEnabled: false,
        guestViewingEnabled: false,
        guestDownloadsEnabled: false,
        guestUploadUrl: null,
        storageReady: true,
      },
      events: [],
      photos: [],
      total: 0,
      filter: eventId,
      moderation,
      nextCursor: null,
    }),
  );
}

it.each([true, false])(
  "keeps event and review filters together for creator=%s",
  (creator) => {
    const html = renderGallery(creator);
    expect(html).toContain(`eventId=${eventId}&amp;moderation=PENDING`);
    expect(html).toContain('aria-current="page">Pending review');
  },
);

it.each([
  ["REJECTED", "No rejected photos"],
  ["APPROVED", "No approved photos yet"],
  ["PENDING", "No photos pending review"],
] as const)(
  "distinguishes %s results from an empty wedding",
  (filter, label) => {
    const html = renderGallery(false, filter);
    expect(html).toContain(label);
    expect(html).not.toContain("No wedding photos yet");
  },
);
it("shows combined wedding usage including reservations", () => {
  const html = renderGallery(true);
  expect(html).toMatch(/<meter[^>]*max="1000000000"[^>]*value="600000000"/);
  expect(html).toContain("400.0 MB");
  expect(html).toContain("100.0 MB reserved");
});
