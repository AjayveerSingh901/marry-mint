import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { getExpenseFormView } from "../server/expense.service";
import { ExpenseForm } from "./expense-form";

export async function ExpenseEditor({ expenseId }: { expenseId?: string }) {
  const view = await getExpenseFormView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    expenseId,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="expenses"
    >
      <ExpenseForm
        expense={view.expense}
        vendors={view.vendors}
        events={view.events.map(({ id, name, archivedAt }) => ({
          id,
          name,
          archivedAt,
        }))}
        weddingId={view.wedding.id}
        totalExpensePaise={view.summary.totalExpensePaise}
      />
    </WorkspaceShell>
  );
}
