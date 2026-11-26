import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import { expenseCategoryLabels, type ExpenseSummary } from "../contracts";
import { formatINR } from "../money";
import styles from "./expenses.module.css";

const chartColors = ["#0057b8", "#795723", "#a86e2f", "#5d6c8e", "#727643"];

export function ExpenseTotals({
  summary,
  dashboard = false,
}: {
  summary: ExpenseSummary;
  dashboard?: boolean;
}) {
  const categories = dashboard
    ? summary.byCategory.slice(0, 3)
    : summary.byCategory;
  return (
    <section
      className={`${styles.totals} ${dashboard ? styles.dashboardTotals : ""}`}
      aria-labelledby="total-wedding-expense"
    >
      <div>
        <h2 id="total-wedding-expense">
          <WorkspaceIcon name="expenses" />{" "}
          {dashboard ? "Paid expenses" : "Total wedding expense"}
        </h2>
        <p className={styles.totalValue}>
          {formatINR(summary.totalExpensePaise)}
        </p>
        <p className={styles.muted}>
          Includes payments and advances already made.
        </p>
      </div>
      {categories.length > 0 && (
        <div className={styles.breakdown}>
          <h3>{dashboard ? "Top categories" : "Spending by category"}</h3>
          {!dashboard && (
            <div className={styles.bar} aria-hidden="true">
              {categories.map(({ category, amountPaise }, index) => (
                <span
                  key={category}
                  style={{
                    flexGrow: amountPaise,
                    backgroundColor: chartColors[index % chartColors.length],
                  }}
                />
              ))}
            </div>
          )}
          <ul>
            {categories.map(({ category, amountPaise }, index) => (
              <li key={category}>
                <span
                  className={styles.dot}
                  aria-hidden="true"
                  style={{
                    backgroundColor: chartColors[index % chartColors.length],
                  }}
                />
                <span>{expenseCategoryLabels[category]}</span>
                <strong>{formatINR(amountPaise)}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      {dashboard && (
        <a className={styles.textAction} href="/app/expenses">
          View expenses <WorkspaceIcon name="arrow" />
        </a>
      )}
    </section>
  );
}
