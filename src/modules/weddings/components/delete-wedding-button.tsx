"use client";

import { useId, useRef, useState } from "react";
import styles from "./wedding.module.css";
import { WorkspaceIcon } from "./workspace-icon";
import workspaceStyles from "./workspace.module.css";

export function DeleteWeddingButton({ weddingId }: { weddingId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const titleId = useId();
  const descriptionId = useId();

  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/wedding", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedWeddingId: weddingId,
          confirmation: "DELETE",
        }),
      });
      if (response.ok) {
        window.location.replace("/app/wedding/new");
        return;
      }
      setMessage(
        response.status === 401
          ? "Your session has expired. Sign in again before deleting."
          : response.status === 403
            ? "Only the Admin who created the wedding can delete it."
            : "We couldn’t delete your wedding. Refresh the page and try again.",
      );
    } catch {
      setMessage("Check your connection and try again.");
    }
    pending.current = false;
    setSubmitting(false);
  }

  return (
    <>
      <button
        type="button"
        className={workspaceStyles.weddingAction}
        data-variant="danger"
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          cancelButton.current?.focus();
        }}
      >
        <span className={workspaceStyles.weddingActionIcon}>
          <WorkspaceIcon name="trash" />
        </span>
        <span>Delete wedding</span>
      </button>
      <dialog
        ref={dialog}
        className={styles.deleteDialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (pending.current) event.preventDefault();
        }}
      >
        <h2 id={titleId}>Delete this wedding?</h2>
        <p id={descriptionId}>
          This will archive the wedding and remove access for everyone in it.
          You’ll return to the wedding creation screen.
        </p>
        <div className={styles.actions}>
          <button
            ref={cancelButton}
            type="button"
            className="button button-text"
            disabled={submitting}
            onClick={() => dialog.current?.close()}
          >
            Keep wedding
          </button>
          <button
            type="button"
            className={`button ${styles.confirmDelete}`}
            disabled={submitting}
            onClick={remove}
          >
            {submitting ? "Deleting…" : "Delete wedding"}
          </button>
        </div>
        <p role="alert" className={styles.message}>
          {message}
        </p>
      </dialog>
    </>
  );
}
