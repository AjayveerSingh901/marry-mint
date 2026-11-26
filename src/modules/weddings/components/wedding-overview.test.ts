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

it("features the first upcoming event while keeping later events and planning destinations available", () => {
  const first = {
    id: "b".repeat(24),
    version: 0,
    name: "Engagement",
    startsAt: "2027-02-12T04:30:00Z",
    venueName: "Courtyard",
    dressCode: "Traditional",
    archivedAt: null,
  };
  const second = {
    ...first,
    id: "c".repeat(24),
    name: "Haldi",
    startsAt: "2027-02-13T04:30:00Z",
  };
  const html = renderToStaticMarkup(
    createElement(WeddingOverview, {
      wedding,
      upcomingEvents: [first, second],
      expenseSummary: {
        totalExpensePaise: 125000,
        currency: "INR",
        byCategory: [],
      },
    }),
  );

  expect(html).toMatch(/Next celebration<\/span><h3>Engagement<\/h3>/);
  expect(html.match(/Next celebration/g)).toHaveLength(1);
  expect(html).toContain("Courtyard");
  expect(html).toContain("Traditional");
  expect(html).toContain(`href="/app/events/${second.id}/edit"`);
  for (const path of ["/app/tasks", "/app/guests", "/app/expenses"]) {
    expect(html).toContain(`href="${path}"`);
  }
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
