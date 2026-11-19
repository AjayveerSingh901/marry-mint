"use client";
import { useId, useRef, useState } from "react";
import type { TaskDetails } from "../contracts";
import styles from "./tasks.module.css";

export function DeleteTaskButton({
  task,
}: {
  task: Pick<TaskDetails, "id" | "title" | "version">;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const title = useId(),
    description = useId();
  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: "DELETE",
          expectedVersion: task.version,
        }),
      });
      if (response.ok) {
        window.location.replace("/app/tasks");
        return;
      }
      setMessage(
        response.status === 409
          ? "This task changed. Reload it before deleting."
          : response.status === 401
            ? "Your session expired. Sign in again."
            : response.status === 404
              ? "This task is no longer available. Return to Tasks."
              : "We couldn’t delete this task. Please try again.",
      );
    } catch {
      setMessage(
        "Check your connection and the Tasks list before trying again.",
      );
    }
    pending.current = false;
    setSaving(false);
  }
  return (
    <>
      <button
        type="button"
        className={styles.deleteButton}
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          cancel.current?.focus();
        }}
      >
        Delete task
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={title}
        aria-describedby={description}
        onCancel={(event) => {
          if (pending.current) event.preventDefault();
        }}
      >
        <h2 id={title}>Delete “{task.title}”?</h2>
        <p id={description}>
          This permanently removes the task. This action cannot be undone.
        </p>
        <div className={styles.actions}>
          <button
            ref={cancel}
            type="button"
            className="button button-text"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Keep task
          </button>
          <button
            type="button"
            className={`button ${styles.danger}`}
            disabled={saving}
            onClick={remove}
          >
            {saving ? "Deleting…" : "Delete task"}
          </button>
        </div>
        <p role="alert" className={styles.error}>
          {message}
        </p>
      </dialog>
    </>
  );
}
