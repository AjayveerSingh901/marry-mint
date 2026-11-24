import "server-only";
import type { z } from "zod";
import { listEventsForWedding } from "@/modules/events/server/event.repository";
import { listVendorReferences } from "@/modules/vendors/server/vendor.repository";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  expenseCreateSchema,
  expenseDeleteSchema,
  expenseIdSchema,
  expenseQuerySchema,
  expenseUpdateSchema,
} from "../contracts";
import {
  deleteExpenseRecord,
  expenseSummaryForWedding,
  findExpenseForWedding,
  insertExpense,
  listExpensesForWedding,
  updateExpenseRecord,
} from "./expense.repository";

function validate<T>(result: z.ZodSafeParseResult<T>) {
  if (result.success) return result.data;
  throw new AppError(
    "VALIDATION_ERROR",
    "Please check the expense details.",
    400,
    Object.fromEntries(
      result.error.issues.map((issue) => [
        String(issue.path[0] ?? "form"),
        issue.message,
      ]),
    ),
  );
}

function validId(id: string) {
  const result = expenseIdSchema.safeParse(id);
  if (!result.success)
    throw new AppError("NOT_FOUND", "Expense not found.", 404);
  return result.data;
}

async function getExpenseListContext(
  token: string | undefined,
  query: unknown,
) {
  const workspace = await getPlanningWorkspace(token);
  const filters = validate(expenseQuerySchema.safeParse(query));
  return { ...workspace, filters };
}

export async function getExpenseList(
  token: string | undefined,
  query: unknown,
) {
  const { wedding, filters } = await getExpenseListContext(token, query);
  return listExpensesForWedding(wedding.id, filters);
}

export async function getExpensesView(
  token: string | undefined,
  query: unknown,
) {
  const workspace = await getExpenseListContext(token, query);
  const weddingId = workspace.wedding.id;
  const [list, summary, events, vendors] = await Promise.all([
    listExpensesForWedding(weddingId, workspace.filters),
    expenseSummaryForWedding(weddingId),
    listEventsForWedding(weddingId, { includeArchived: true }),
    listVendorReferences(weddingId, { includeArchived: true }),
  ]);
  return { ...workspace, ...list, summary, events, vendors };
}

export async function getExpenseSummary(token: string | undefined) {
  const { wedding } = await getPlanningWorkspace(token);
  return expenseSummaryForWedding(wedding.id);
}

export async function getExpenseFormView(
  token: string | undefined,
  id?: string,
) {
  const workspace = await getPlanningWorkspace(token);
  const weddingId = workspace.wedding.id;
  const [expense, events, summary, vendors] = await Promise.all([
    id ? findExpenseForWedding(weddingId, validId(id)) : undefined,
    listEventsForWedding(weddingId, { includeArchived: false }),
    expenseSummaryForWedding(weddingId),
    listVendorReferences(weddingId, { includeArchived: false }),
  ]);
  return { ...workspace, expense, events, summary, vendors };
}

export async function getExpense(token: string | undefined, id: string) {
  const { wedding } = await getPlanningWorkspace(token);
  return findExpenseForWedding(wedding.id, validId(id));
}

export async function createExpense(token: string | undefined, input: unknown) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const { expectedWeddingId, ...fields } = validate(
    expenseCreateSchema.safeParse(input),
  );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen Add expense.",
      409,
    );
  return insertExpense({ userId: user.id, weddingId: wedding.id }, fields);
}

export async function updateExpense(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const expenseId = validId(id);
  const { expectedVersion, ...changes } = validate(
    expenseUpdateSchema.safeParse(input),
  );
  return updateExpenseRecord(
    { userId: user.id, weddingId: wedding.id },
    expenseId,
    expectedVersion,
    changes,
  );
}

export async function deleteExpense(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { user, wedding } = await getPlanningWorkspace(token);
  const expenseId = validId(id);
  const { expectedVersion } = validate(expenseDeleteSchema.safeParse(input));
  await deleteExpenseRecord(
    { userId: user.id, weddingId: wedding.id },
    expenseId,
    expectedVersion,
  );
}
