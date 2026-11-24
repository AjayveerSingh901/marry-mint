import "server-only";
import type { z } from "zod";
import { listEventsForWedding } from "@/modules/events/server/event.repository";
import {
  expensePaymentsByVendor,
  listExpensesForWedding,
} from "@/modules/expenses/server/expense.repository";
import { expenseQuerySchema } from "@/modules/expenses/contracts";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  vendorArchiveSchema,
  vendorCreateSchema,
  vendorIdSchema,
  vendorQuerySchema,
  vendorUpdateSchema,
} from "../contracts";
import {
  changeVendorRecord,
  createVendorRecord,
  getVendorRecord,
  listVendors,
  vendorDirectoryTotals,
} from "./vendor.repository";

function validate<T>(result: z.ZodSafeParseResult<T>) {
  if (result.success) return result.data;
  throw new AppError(
    "VALIDATION_ERROR",
    "Please check the vendor details.",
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
  const result = vendorIdSchema.safeParse(id);
  if (!result.success)
    throw new AppError("NOT_FOUND", "Vendor not found.", 404);
  return result.data;
}

export async function getVendorList(token: string | undefined, query: unknown) {
  const { wedding } = await getPlanningWorkspace(token);
  return listVendors(wedding.id, validate(vendorQuerySchema.safeParse(query)));
}

export async function getVendorsView(
  token: string | undefined,
  query: unknown,
) {
  const workspace = await getPlanningWorkspace(token);
  const filters = validate(vendorQuerySchema.safeParse(query));
  const id = workspace.wedding.id;
  const [list, events, payments, totals] = await Promise.all([
    listVendors(id, filters, filters.includeArchived),
    listEventsForWedding(id, { includeArchived: true }),
    expensePaymentsByVendor(id),
    vendorDirectoryTotals(id),
  ]);
  const paidByVendor = new Map(
    payments.map((row) => [String(row._id), row.paidPaise]),
  );
  return {
    ...workspace,
    ...list,
    filters,
    events,
    totals,
    linkedPaise: payments.reduce((total, row) => total + row.paidPaise, 0),
    vendors: list.vendors.map((vendor) => ({
      ...vendor,
      paidPaise: paidByVendor.get(vendor.id) ?? 0,
    })),
  };
}

export async function getVendor(token: string | undefined, id: string) {
  const { wedding } = await getPlanningWorkspace(token);
  return getVendorRecord(wedding.id, validId(id));
}

export async function getVendorEditor(token: string | undefined, id?: string) {
  const workspace = await getPlanningWorkspace(token);
  const weddingId = workspace.wedding.id;
  const vendor = id ? await getVendorRecord(weddingId, validId(id)) : undefined;
  if (vendor?.archivedAt)
    throw new AppError("NOT_FOUND", "Vendor not found.", 404);
  const [events, paid, recent] = await Promise.all([
    listEventsForWedding(weddingId, { includeArchived: Boolean(vendor) }),
    vendor ? expensePaymentsByVendor(weddingId, vendor.id) : [],
    vendor
      ? listExpensesForWedding(
          weddingId,
          expenseQuerySchema.parse({ vendorId: vendor.id, limit: 3 }),
        )
      : undefined,
  ]);
  return {
    ...workspace,
    vendor,
    events,
    paidPaise: paid[0]?.paidPaise ?? 0,
    recentExpenses: recent?.expenses ?? [],
  };
}

export async function createVendor(token: string | undefined, input: unknown) {
  const { wedding, user } = await getPlanningWorkspace(token);
  const { expectedWeddingId, ...fields } = validate(
    vendorCreateSchema.safeParse(input),
  );
  if (expectedWeddingId !== wedding.id)
    throw new AppError(
      "WEDDING_CHANGED",
      "Your wedding changed. Reopen Add vendor.",
      409,
    );
  return createVendorRecord({ weddingId: wedding.id, userId: user.id }, fields);
}

export async function updateVendor(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { wedding, user } = await getPlanningWorkspace(token);
  const { expectedVersion, ...changes } = validate(
    vendorUpdateSchema.safeParse(input),
  );
  return changeVendorRecord(
    { weddingId: wedding.id, userId: user.id },
    validId(id),
    expectedVersion,
    changes,
  );
}

export async function deleteVendor(
  token: string | undefined,
  id: string,
  input: unknown,
) {
  const { wedding, user } = await getPlanningWorkspace(token);
  const { expectedVersion } = validate(vendorArchiveSchema.safeParse(input));
  await changeVendorRecord(
    { weddingId: wedding.id, userId: user.id },
    validId(id),
    expectedVersion,
    { archivedAt: new Date() },
  );
}
