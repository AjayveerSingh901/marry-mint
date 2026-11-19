import { expect, it } from "vitest";
import {
  formatTaskDate,
  taskDueInstant,
  taskIsOverdue,
  taskLocalDate,
} from "./dates";
it("converts Indian date-only deadlines at local midnight and roundtrips leap days", () => {
  expect(taskDueInstant("2032-02-29", "Asia/Kolkata")).toBe(
    "2032-02-28T18:30:00.000Z",
  );
  expect(taskLocalDate("2032-02-28T18:30:00Z", "Asia/Kolkata")).toBe(
    "2032-02-29",
  );
  expect(taskDueInstant("", "Asia/Kolkata")).toBe(null);
});
it("uses wedding timezones through daylight saving changes rather than host offsets", () => {
  expect(taskDueInstant("2030-07-01", "Europe/London")).toBe(
    "2030-06-30T23:00:00.000Z",
  );
  expect(taskDueInstant("2030-01-01", "Europe/London")).toBe(
    "2030-01-01T00:00:00.000Z",
  );
});
it("does not mark today's or completed deadlines overdue", () => {
  const now = new Date("2030-02-14T01:00:00Z");
  const task = { status: "TODO", dueDate: "2030-02-13T18:30:00Z" };
  expect(taskIsOverdue(task, "Asia/Kolkata", now)).toBe(false);
  expect(
    taskIsOverdue(
      { ...task, dueDate: "2030-02-12T18:30:00Z" },
      "Asia/Kolkata",
      now,
    ),
  ).toBe(true);
  expect(
    taskIsOverdue({ ...task, status: "COMPLETED" }, "Asia/Kolkata", now),
  ).toBe(false);
  expect(taskIsOverdue({ ...task, dueDate: null }, "Asia/Kolkata", now)).toBe(
    false,
  );
  expect(formatTaskDate(task.dueDate, "Asia/Kolkata")).toBe("14 Feb 2030");
});
