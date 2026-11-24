"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import type { VendorReference } from "@/modules/vendors/contracts";
import {
  expenseCategories,
  expenseCategoryLabels,
  expenseFieldsSchema,
  type ExpenseDetails,
  type ExpenseEvent,
} from "../contracts";
import { formatINR, parseRupees, rupeesInputValue } from "../money";
import { DeleteExpenseButton } from "./delete-expense-button";
import styles from "./expenses.module.css";

export function ExpenseForm({
  expense,
  events,
  vendors,
  weddingId,
  totalExpensePaise,
}: {
  expense?: ExpenseDetails;
  events: ExpenseEvent[];
  vendors: VendorReference[];
  weddingId: string;
  totalExpensePaise: number;
}) {
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [amount, setAmount] = useState(
    expense ? rupeesInputValue(expense.amountPaise) : "",
  );
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const parsedAmount = parseRupees(amount);
  const projectedTotal =
    parsedAmount === undefined
      ? undefined
      : totalExpensePaise - (expense?.amountPaise ?? 0) + parsedAmount;
  const missingEvent =
    expense?.eventId && !events.some((event) => event.id === expense.eventId);
  const missingVendor =
    expense?.vendorId &&
    !vendors.some((vendor) => vendor.id === expense.vendorId);

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (pending) return;
    const firstError = Object.keys(issues)[0];
    const field = firstError
      ? formRef.current?.elements.namedItem(firstError)
      : null;
    if (field instanceof HTMLElement) field.focus();
  }, [issues, pending]);

  function errorProps(name: string) {
    return {
      "aria-invalid": Boolean(issues[name]),
      "aria-describedby": issues[name] ? `expense-error-${name}` : undefined,
    };
  }
  function fieldError(name: string) {
    return (
      issues[name] && (
        <span
          id={`expense-error-${name}`}
          className={styles.error}
          role="alert"
        >
          {issues[name]}
        </span>
      )
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const values = new FormData(event.currentTarget);
    const result = expenseFieldsSchema.safeParse({
      title: values.get("title"),
      amountPaise: parsedAmount ?? 0,
      currency: "INR",
      expenseDate: values.get("expenseDate"),
      category: values.get("category"),
      eventId: values.get("eventId") || null,
      vendorId: values.get("vendorId") || null,
      notes: values.get("notes"),
    });
    setMessage("");
    if (!result.success) {
      const fieldIssues = Object.fromEntries(
        result.error.issues.map((issue) => [
          String(issue.path[0]),
          issue.message,
        ]),
      );
      if (parsedAmount === undefined)
        fieldIssues.amountPaise =
          "Enter a positive amount with up to two decimal places.";
      setIssues(fieldIssues);
      return;
    }
    setIssues({});
    submitting.current = true;
    setPending(true);
    let navigating = false;
    try {
      const response = await fetch(
        expense ? `/api/expenses/${expense.id}` : "/api/expenses",
        {
          method: expense ? "PATCH" : "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...result.data,
            ...(expense
              ? { expectedVersion: expense.version }
              : { expectedWeddingId: weddingId }),
          }),
        },
      );
      const body = await response.json().catch(() => null);
      if (response.ok && typeof body?.data?.id === "string") {
        navigating = true;
        window.location.replace("/app/expenses");
        return;
      }
      if (body?.error?.details && typeof body.error.details === "object") {
        setIssues(
          Object.fromEntries(
            Object.entries(body.error.details).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === "string",
            ),
          ),
        );
      }
      setMessage(
        typeof body?.error?.message === "string"
          ? body.error.message
          : "Couldn’t save the expense. Try again.",
      );
    } catch {
      setMessage(
        "Couldn’t confirm the save. Check the expense list before trying again.",
      );
    } finally {
      if (!navigating) {
        submitting.current = false;
        setPending(false);
      }
    }
  }

  return (
    <div className={styles.ledger}>
      <a href="/app/expenses" className={styles.textAction}>
        ← Back to expenses
      </a>
      <header className={styles.heading}>
        <div>
          <h1>{expense ? "Edit expense" : "Add expense"}</h1>
          <p>Record a payment, deposit, or advance already made.</p>
        </div>
      </header>
      <div className={styles.editor}>
        <form
          method="post"
          noValidate
          ref={formRef}
          className={styles.form}
          onSubmit={save}
          aria-busy={pending}
        >
          <fieldset className={styles.fields} disabled={!ready || pending}>
            <label>
              Expense title
              <input
                name="title"
                required
                maxLength={200}
                defaultValue={expense?.title}
                placeholder="e.g. Venue booking payment"
                {...errorProps("title")}
              />
              {fieldError("title")}
            </label>
            <label>
              Amount in rupees (₹)
              <input
                name="amountPaise"
                inputMode="decimal"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="e.g. 15000.50"
                {...errorProps("amountPaise")}
              />
              {fieldError("amountPaise")}
            </label>
            <div className={styles.formPair}>
              <label>
                Payment date
                <input
                  name="expenseDate"
                  type="date"
                  required
                  defaultValue={expense?.expenseDate}
                  {...errorProps("expenseDate")}
                />
                {fieldError("expenseDate")}
              </label>
              <label>
                Category
                <select
                  name="category"
                  required
                  defaultValue={expense?.category ?? ""}
                  {...errorProps("category")}
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {expenseCategories.map((category) => (
                    <option key={category} value={category}>
                      {expenseCategoryLabels[category]}
                    </option>
                  ))}
                </select>
                {fieldError("category")}
              </label>
            </div>
            <label>
              Linked wedding event (optional)
              <select
                name="eventId"
                defaultValue={expense?.eventId ?? ""}
                {...errorProps("eventId")}
              >
                <option value="">General wedding</option>
                {missingEvent && (
                  <option value={expense.eventId ?? ""}>
                    {expense.event
                      ? `${expense.event.name} (archived)`
                      : "Event unavailable"}
                  </option>
                )}
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>
              {fieldError("eventId")}
            </label>
            <label>
              Linked vendor (optional)
              <select
                name="vendorId"
                defaultValue={expense?.vendorId ?? ""}
                {...errorProps("vendorId")}
                aria-describedby={
                  issues.vendorId
                    ? "expense-error-vendorId"
                    : "expense-vendor-hint"
                }
              >
                <option value="">No vendor linked</option>
                {missingVendor && (
                  <option value={expense.vendorId ?? ""}>
                    {expense.vendor
                      ? `${expense.vendor.name} (archived)`
                      : "Vendor unavailable"}
                  </option>
                )}
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.name}
                  </option>
                ))}
              </select>
              <small id="expense-vendor-hint">
                {missingVendor
                  ? "You can keep the existing link, clear it, or select an active vendor."
                  : "A linked payment appears in the vendor’s paid-to-date total."}
              </small>
              {fieldError("vendorId")}
            </label>
            <label>
              Notes (optional)
              <textarea
                name="notes"
                rows={4}
                maxLength={2000}
                defaultValue={expense?.notes}
              />
            </label>
            <div className={styles.actions}>
              <a href="/app/expenses" className={styles.secondary}>
                Cancel
              </a>
              <button className="button button-primary" type="submit">
                {pending
                  ? "Saving…"
                  : expense
                    ? "Save changes"
                    : "Save expense"}
              </button>
            </div>
          </fieldset>
          <p role="status" className={styles.error}>
            {message}
          </p>
        </form>
        <aside className={styles.impact} aria-labelledby="expense-impact">
          <h2 id="expense-impact">Effect on wedding total</h2>
          <dl>
            <div>
              <dt>Current total</dt>
              <dd>{formatINR(totalExpensePaise)}</dd>
            </div>
            {projectedTotal !== undefined &&
              Number.isSafeInteger(projectedTotal) && (
                <div>
                  <dt>After saving this expense</dt>
                  <dd>{formatINR(projectedTotal)}</dd>
                </div>
              )}
          </dl>
        </aside>
      </div>
      {expense && (
        <section className={styles.dangerZone} aria-labelledby="delete-expense">
          <div>
            <h2 id="delete-expense">Delete this expense</h2>
            <p>Removing this payment will update your wedding expense total.</p>
          </div>
          <DeleteExpenseButton expense={expense} returnToList />
        </section>
      )}
    </div>
  );
}
