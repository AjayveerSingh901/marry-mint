import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TaskForm } from "./task-form";
import { TaskList } from "./task-list";
import type { TaskDetails } from "../contracts";

const task: TaskDetails = {
  id: "b".repeat(24),
  version: 2,
  title: "Book artist",
  description: "Notes",
  eventId: "c".repeat(24),
  event: {
    id: "c".repeat(24),
    name: "Mehendi",
    archivedAt: "2030-01-01T00:00:00Z",
  },
  dueDate: "2030-02-13T18:30:00Z",
  status: "TODO",
  completedAt: null,
};
it("blocks pre-hydration native form submissions", () => {
  const html = renderToStaticMarkup(
    createElement(TaskForm, {
      weddingId: "a".repeat(24),
      timeZone: "Asia/Kolkata",
      events: [],
    }),
  );
  expect(html).toMatch(/<fieldset[^>]*disabled=""/);
});
it("prefills the wedding-local day rather than the UTC date and retains archived links", () => {
  const html = renderToStaticMarkup(
    createElement(TaskForm, {
      weddingId: "a".repeat(24),
      timeZone: "Asia/Kolkata",
      events: [],
      task,
    }),
  );
  expect(html).toMatch(/<input[^>]*name="day"[^>]*value="14"/);
  expect(html).toContain(`value="${task.eventId}" selected=""`);
  expect(html).toContain("archived — keep or clear");
});
it("preserves status filters in pagination and disables completion before hydration", () => {
  const html = renderToStaticMarkup(
    createElement(TaskList, {
      tasks: [task],
      counts: { all: 30, todo: 30, completed: 0 },
      pagination: { page: 1, limit: 20, total: 30, totalPages: 2 },
      filters: { status: "TODO", page: 1, limit: 20 },
      timeZone: "Asia/Kolkata",
    }),
  );
  expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*disabled=""/);
  expect(html).toContain("status=TODO&amp;page=2&amp;limit=20");
  expect(html).toContain("Mehendi (archived)");
});
