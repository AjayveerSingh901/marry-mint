import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { EventForm } from "./event-form";
import { EventList } from "./event-list";

const event = {
  id: "c".repeat(24),
  name: "Sangeet",
  type: "SANGEET" as const,
  version: 2,
  archivedAt: null,
  startsAt: "2030-02-13T14:00:00Z",
  endsAt: "2030-02-13T18:30:00Z",
  venueName: "Garden",
  description: "Family celebration",
};
it("disables native submissions before hydration", () => {
  const html = renderToStaticMarkup(
    createElement(EventForm, {
      weddingId: "a".repeat(24),
      defaultDate: "2030-02-14",
    }),
  );
  expect(html).toMatch(/<fieldset[^>]*disabled=""/);
  expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
});
it("prefills dates and clock times in India, including a next-day midnight end", () => {
  const html = renderToStaticMarkup(
    createElement(EventForm, {
      weddingId: "a".repeat(24),
      defaultDate: "2030-02-14",
      initialValues: event,
    }),
  );
  expect(html).toMatch(/<input[^>]*id="startDay"[^>]*value="13"/);
  expect(html).toMatch(/<input[^>]*id="endDay"[^>]*value="14"/);
  expect(html).toMatch(/<input[^>]*id="startTime"[^>]*value="19:30"/);
  expect(html).toMatch(/<input[^>]*id="endTime"[^>]*value="00:00"/);
});
it("groups event cards by their Indian calendar dates", () => {
  const html = renderToStaticMarkup(
    createElement(EventList, {
      events: [
        { ...event, startsAt: "2030-02-13T18:00:00Z" },
        {
          ...event,
          id: "d".repeat(24),
          startsAt: "2030-02-13T19:00:00Z",
          endsAt: null,
        },
      ],
    }),
  );
  expect(html.match(/<section[^>]*aria-label=/g)).toHaveLength(2);
  expect(html).toContain("13 February 2030");
  expect(html).toContain("14 February 2030");
});
