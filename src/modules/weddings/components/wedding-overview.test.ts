import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { WeddingOverview } from "./wedding-overview";

const wedding = {
  id: "a".repeat(24),
  brideName: "Ananya",
  groomName: "Rohan",
  weddingDate: "2027-02-14",
  timeZone: "America/Los_Angeles",
  location: { formattedAddress: "Los Angeles" },
  website: { slug: "our-wedding" },
  role: "ADMIN",
  isCreator: true,
};

it("displays the stored calendar date without shifting to the previous day in western time zones", () => {
  const html = renderToStaticMarkup(
    createElement(WeddingOverview, { wedding }),
  );
  expect(html).toContain('<time dateTime="2027-02-14">14 February 2027</time>');
});

it("offers edit to Admins and delete only to the creator Admin", () => {
  const admin = renderToStaticMarkup(
    createElement(WeddingOverview, { wedding }),
  );
  const manager = renderToStaticMarkup(
    createElement(WeddingOverview, {
      wedding: { ...wedding, role: "MANAGER" },
    }),
  );
  const invitedAdmin = renderToStaticMarkup(
    createElement(WeddingOverview, {
      wedding: { ...wedding, isCreator: false },
    }),
  );
  expect(admin).toContain("Delete wedding");
  expect(admin).toContain('href="/app/wedding/edit"');
  expect(invitedAdmin).toContain('href="/app/wedding/edit"');
  expect(invitedAdmin).not.toContain("Delete wedding");
  expect(manager).not.toContain("Delete wedding");
  expect(manager).not.toContain('href="/app/wedding/edit"');
});

it("shows a manually entered time without shifting it to another zone", () => {
  const html = renderToStaticMarkup(
    createElement(WeddingOverview, {
      wedding: { ...wedding, weddingTime: "18:30" },
    }),
  );
  expect(html).toMatch(/<time dateTime="18:30">6:30\s*pm<\/time>/i);
  expect(html).not.toContain("America/Los_Angeles");
});

it("supports older weddings without a saved time", () => {
  const html = renderToStaticMarkup(
    createElement(WeddingOverview, { wedding }),
  );
  expect(html).toContain("To be decided");
});

it.each([
  ["2027-02-14T12:00:00Z", "Today’s the day!"],
  ["2027-02-15T12:00:00Z", "day since your wedding"],
])("shows the appropriate wedding-day state at %s", (timestamp, label) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(timestamp));
  try {
    const html = renderToStaticMarkup(
      createElement(WeddingOverview, { wedding }),
    );
    expect(html).toContain(label);
  } finally {
    vi.useRealTimers();
  }
});
