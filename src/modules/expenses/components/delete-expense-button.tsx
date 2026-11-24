"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { ExpenseDetails } from "../contracts";
import { formatINR } from "../money";
import styles from "./expenses.module.css";

export function DeleteExpenseButton({
  expense,
  returnToList = false,
}: {
  expense: ExpenseDetails;
  returnToList?: boolean;
}) {
  const router = useRouter();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        method: "DELETE",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: "DELETE",
          expectedVersion: expense.version,
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || body?.success !== true) {
        setError(
          typeof body?.error?.message === "string"
            ? body.error.message
            : "Couldn’t delete the expense. Try again.",
        );
        return;
      }
      if (returnToList) {
        window.location.replace("/app/expenses");
      } else {
        dialog.current?.close();
        router.refresh();
      }
    } catch {
      setError(
        "Couldn’t confirm the deletion. Refresh the page before trying again.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.dangerLink}
        aria-label={`Delete ${expense.title}`}
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        {returnToList ? "Delete expense" : "Delete"}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <h2 id={titleId}>Delete expense?</h2>
        <p>
          Permanently remove <strong>{expense.title}</strong> (
          {formatINR(expense.amountPaise)}). This updates your Total Wedding
          Expense.
        </p>
        <p className={styles.error} role="status">
          {error}
        </p>
        <div className={styles.actions}>
          <button
            className={styles.secondary}
            type="button"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Keep expense
          </button>
          <button
            className={styles.dangerButton}
            type="button"
            disabled={pending}
            onClick={remove}
          >
            {pending ? "Deleting…" : "Delete expense"}
          </button>
        </div>
      </dialog>
    </>
  );
}
