import type { Metadata } from "next";
import { ExpenseEditor } from "@/modules/expenses/components/expense-editor";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Add expense | Marry Mint" };

export default function NewExpensePage() {
  return <ExpenseEditor />;
}
