import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import {
  ExpenseList,
  expenseListHref,
} from "@/modules/expenses/components/expense-list";
import { getExpensesView } from "@/modules/expenses/server/expense.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding expenses | Marry Mint" };

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  let filterError: string | undefined;
  const view = await getExpensesView(token, await searchParams).catch(
    async (error: unknown) => {
      if (error instanceof AppError && error.code === "VALIDATION_ERROR") {
        filterError =
          error.details?.to ??
          "Invalid expense filters. Check the category, event, vendor, or date range.";
        return getExpensesView(token, {}).catch(eventPageError);
      }
      return eventPageError(error);
    },
  );
  const lastPage = Math.max(view.pagination.totalPages, 1);
  if (view.pagination.page > lastPage)
    redirect(expenseListHref(view.filters, lastPage));
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="expenses"
    >
      <ExpenseList
        expenses={view.expenses}
        events={view.events}
        vendors={view.vendors}
        summary={view.summary}
        filters={view.filters}
        pagination={view.pagination}
        filterError={filterError}
      />
    </WorkspaceShell>
  );
}
