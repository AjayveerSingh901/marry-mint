import type { Metadata } from "next";
import { ExpenseEditor } from "@/modules/expenses/components/expense-editor";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit expense | Marry Mint" };

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ expenseId: string }>;
}) {
  return <ExpenseEditor expenseId={(await params).expenseId} />;
}
