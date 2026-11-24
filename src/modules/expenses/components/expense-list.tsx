import type { VendorReference } from "@/modules/vendors/contracts";
import type {
  ExpenseDetails,
  ExpenseEvent,
  ExpenseFilters,
  ExpensePagination,
  ExpenseSummary,
} from "../contracts";
import { expenseCategories, expenseCategoryLabels } from "../contracts";
import { formatINR } from "../money";
import { DeleteExpenseButton } from "./delete-expense-button";
import { ExpenseTotals } from "./expense-summary";
import styles from "./expenses.module.css";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function expenseListHref(filters: ExpenseFilters, page: number) {
  const values = {
    category: filters.category,
    eventId: filters.eventId,
    vendorId: filters.vendorId,
    from: filters.from,
    to: filters.to,
    page: page > 1 ? String(page) : undefined,
    limit: filters.limit === 20 ? undefined : String(filters.limit),
  };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values))
    if (value) query.set(key, value);
  const search = query.toString();
  return search ? `/app/expenses?${search}` : "/app/expenses";
}

export function ExpenseList({
  expenses,
  events,
  vendors,
  filters,
  pagination,
  summary,
  filterError,
}: {
  expenses: ExpenseDetails[];
  events: ExpenseEvent[];
  vendors: VendorReference[];
  filters: ExpenseFilters;
  pagination: ExpensePagination;
  summary: ExpenseSummary;
  filterError?: string;
}) {
  const filtered = Boolean(
    filters.category ||
    filters.eventId ||
    filters.vendorId ||
    filters.from ||
    filters.to,
  );
  return (
    <div className={styles.ledger}>
      <header className={styles.heading}>
        <div>
          <h1>Wedding expenses</h1>
          <p>Record payments, deposits, and advances you’ve already made.</p>
        </div>
        <a href="/app/expenses/new" className="button button-primary">
          + Add expense
        </a>
      </header>
      <ExpenseTotals summary={summary} />
      <form
        action="/app/expenses"
        method="get"
        className={styles.filters}
        aria-label="Filter expenses"
      >
        <label>
          Category
          <select name="category" defaultValue={filters.category ?? ""}>
            <option value="">All categories</option>
            {expenseCategories.map((category) => (
              <option key={category} value={category}>
                {expenseCategoryLabels[category]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Wedding event
          <select name="eventId" defaultValue={filters.eventId ?? ""}>
            <option value="">All events</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
                {event.archivedAt ? " (archived)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Vendor
          <select name="vendorId" defaultValue={filters.vendorId ?? ""}>
            <option value="">All vendors</option>
            {filters.vendorId &&
              !vendors.some(({ id }) => id === filters.vendorId) && (
                <option value={filters.vendorId}>Vendor unavailable</option>
              )}
            {vendors.map(({ id, name, archivedAt }) => (
              <option key={id} value={id}>
                {name}
                {archivedAt ? " (archived)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          From date
          <input type="date" name="from" defaultValue={filters.from} />
        </label>
        <label>
          To date
          <input type="date" name="to" defaultValue={filters.to} />
        </label>
        {filters.limit !== 20 && (
          <input type="hidden" name="limit" value={filters.limit} />
        )}
        <div className={styles.actions}>
          <button type="submit" className={styles.secondary}>
            Apply filters
          </button>
          <a href="/app/expenses" className={styles.textAction}>
            Reset filters
          </a>
        </div>
        {filterError && (
          <p className={styles.error} role="alert">
            {filterError}
          </p>
        )}
      </form>
      {expenses.length ? (
        <>
          <div className={styles.listHead} aria-hidden="true">
            <span>Expense and payment date</span>
            <span>Event</span>
            <span>Vendor</span>
            <span>Category</span>
            <span>Amount</span>
            <span>Actions</span>
          </div>
          <ul className={styles.rows} aria-label="Recorded expenses">
            {expenses.map((expense) => (
              <li className={styles.row} key={expense.id}>
                <div className={styles.rowTitle}>
                  <h2>{expense.title}</h2>
                  <time dateTime={expense.expenseDate}>
                    {dateFormatter.format(
                      new Date(`${expense.expenseDate}T00:00:00Z`),
                    )}
                  </time>
                </div>
                <p className={styles.rowEvent}>
                  {expense.event
                    ? `${expense.event.name}${expense.event.archivedAt ? " (archived)" : ""}`
                    : expense.eventId
                      ? "Event unavailable"
                      : "General wedding"}
                </p>
                <p className={styles.rowVendor}>
                  {expense.vendor
                    ? expense.vendor.name +
                      (expense.vendor.archivedAt ? " (archived)" : "")
                    : expense.vendorId
                      ? "Vendor unavailable"
                      : "No vendor linked"}
                </p>
                <p className={styles.category}>
                  {expenseCategoryLabels[expense.category]}
                </p>
                <p className={styles.rowAmount}>
                  {formatINR(expense.amountPaise)}
                </p>
                <div className={styles.rowActions}>
                  <a
                    className={styles.textAction}
                    href={`/app/expenses/${expense.id}/edit`}
                    aria-label={`Edit ${expense.title}`}
                  >
                    Edit
                  </a>
                  <DeleteExpenseButton expense={expense} />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <section className={styles.empty}>
          <h2>
            {filtered
              ? "No expenses match these filters"
              : "No expenses logged yet"}
          </h2>
          <p>
            {filtered
              ? "Try a different category, event, vendor, or date range."
              : "Add the first payment you’ve made for your wedding."}
          </p>
          <a
            className="button button-primary"
            href={filtered ? "/app/expenses" : "/app/expenses/new"}
          >
            {filtered ? "Reset filters" : "Add your first expense"}
          </a>
        </section>
      )}
      {pagination.totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Expense pages">
          {pagination.page > 1 && (
            <a
              className={styles.textAction}
              href={expenseListHref(filters, pagination.page - 1)}
            >
              Previous
            </a>
          )}
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {pagination.page < pagination.totalPages && (
            <a
              className={styles.textAction}
              href={expenseListHref(filters, pagination.page + 1)}
            >
              Next
            </a>
          )}
        </nav>
      )}
    </div>
  );
}
