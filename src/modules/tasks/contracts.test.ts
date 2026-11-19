import { expect, it } from "vitest";
import {
  localTaskSchema,
  taskCreateSchema,
  taskDeleteSchema,
  taskQuerySchema,
  taskUpdateSchema,
} from "./contracts";
const weddingId = "a".repeat(24);
it("trims task titles and allows empty optional associations and dates", () => {
  expect(
    taskCreateSchema.parse({
      title: "  Book henna artist  ",
      eventId: null,
      dueDate: null,
      expectedWeddingId: weddingId,
    }).title,
  ).toBe("Book henna artist");
});
it.each([
  { title: " " },
  { title: "x".repeat(201) },
  { title: "Task", description: "x".repeat(2001) },
  { title: "Task", status: "IN_PROGRESS" },
  { title: "Task", eventId: { $ne: null } },
  { title: "Task", dueDate: "2030-02-14" },
  { title: "Task", weddingId },
  { title: "Task", completedAt: "2030-01-01T00:00:00Z" },
  { title: "Task", priority: "HIGH" },
])("rejects invalid or out-of-scope external input %#", (input) => {
  expect(
    taskCreateSchema.safeParse({ expectedWeddingId: weddingId, ...input })
      .success,
  ).toBe(false);
});
it("requires mutation preconditions and a supported change", () => {
  expect(taskCreateSchema.safeParse({ title: "Task" }).success).toBe(false);
  expect(taskUpdateSchema.safeParse({ expectedVersion: 0 }).success).toBe(
    false,
  );
  expect(taskUpdateSchema.safeParse({ status: "COMPLETED" }).success).toBe(
    false,
  );
  expect(
    taskUpdateSchema.parse({
      expectedVersion: 1,
      eventId: null,
      dueDate: null,
    }),
  ).toMatchObject({ eventId: null, dueDate: null });
  expect(
    taskDeleteSchema.safeParse({ expectedVersion: 0, confirmation: "ARCHIVE" })
      .success,
  ).toBe(false);
});
it("validates list pagination and rejects unsupported filters", () => {
  expect(taskQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  expect(taskQuerySchema.parse({ page: "2", status: "TODO" })).toMatchObject({
    page: 2,
    status: "TODO",
  });
  for (const query of [
    { page: "0" },
    { limit: "101" },
    { limit: "" },
    { mine: "true" },
    { status: ["TODO", "COMPLETED"] },
  ])
    expect(taskQuerySchema.safeParse(query).success).toBe(false);
});
it("rejects partial and nonexistent dates, and permits clearing the date", () => {
  const base = { title: "Task", description: "", eventId: "" };
  expect(
    localTaskSchema.safeParse({ ...base, dueDate: "2030-02-29" }).success,
  ).toBe(false);
  expect(
    localTaskSchema.safeParse({ ...base, dueDate: "2030-02-" }).success,
  ).toBe(false);
  expect(localTaskSchema.parse({ ...base, dueDate: "" }).dueDate).toBe("");
  expect(
    localTaskSchema.safeParse({ ...base, dueDate: "2032-02-29" }).success,
  ).toBe(true);
});
