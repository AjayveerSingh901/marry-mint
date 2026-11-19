import { z } from "zod";

const id = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, "Invalid identifier.")
  .toLowerCase();
export const taskIdSchema = id;
export const taskFieldsSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a task title.").max(200),
  description: z.string().trim().max(2000).optional(),
  eventId: id.nullable().optional(),
  dueDate: z.iso.datetime({ offset: true }).nullable().optional(),
  status: z.enum(["TODO", "COMPLETED"]).optional(),
});
export const taskCreateSchema = taskFieldsSchema.extend({
  expectedWeddingId: id,
});
export const taskUpdateSchema = taskFieldsSchema
  .partial()
  .extend({
    expectedVersion: z.number().int().nonnegative(),
  })
  .refine(
    (value) => Object.keys(value).some((key) => key !== "expectedVersion"),
    "Provide a task detail to update.",
  );
export const taskDeleteSchema = z.strictObject({
  confirmation: z.literal("DELETE"),
  expectedVersion: z.number().int().nonnegative(),
});
export const taskQuerySchema = z.strictObject({
  status: z.enum(["TODO", "COMPLETED"]).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const localTaskSchema = z.strictObject({
  title: taskFieldsSchema.shape.title,
  description: z.string().trim().max(2000),
  eventId: z.union([z.literal(""), id]),
  dueDate: z.union([z.literal(""), z.iso.date("Choose a valid due date.")]),
});
export type TaskInput = z.infer<typeof taskFieldsSchema>;
export type TaskFilters = z.infer<typeof taskQuerySchema>;
export type TaskDetails = {
  id: string;
  version: number;
  title: string;
  description: string;
  eventId: string | null;
  event: { id: string; name: string; archivedAt: string | null } | null;
  dueDate: string | null;
  status: "TODO" | "COMPLETED";
  completedAt: string | null;
};
export type TaskPage = {
  tasks: TaskDetails[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: { all: number; todo: number; completed: number };
};
