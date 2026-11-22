"use client";

import { useId, useRef, useState } from "react";
import type { GuestDetails } from "../contracts";
import styles from "./guests.module.css";

export function DeleteGuestButton({
  guest,
}: {
  guest: Pick<GuestDetails, "id" | "name" | "version">;
}) {
  const title = useId();
  const description = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setDeleting(true);
    setMessage("");
    try {
      const response = await fetch(`/api/guests/${guest.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: guest.version,
          confirmation: "DELETE",
        }),
      });
      if (response.ok) {
        window.location.replace("/app/guests");
        return;
      }
      const body = await response.json().catch(() => null);
      setMessage(
        body?.error?.message ?? "We couldn’t delete this guest group.",
      );
    } catch {
      setMessage(
        "Check your connection and the guest list before trying again.",
      );
    }
    pending.current = false;
    setDeleting(false);
  }
  return (
    <>
      <button
        className={styles.deleteButton}
        type="button"
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          cancel.current?.focus();
        }}
      >
        Delete guest group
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
        <h2 id={title}>Delete “{guest.name}”?</h2>
        <p id={description}>
          This permanently removes the group from your guest list.
        </p>
        <div className={styles.actions}>
          <button
            ref={cancel}
            className="button button-text"
            type="button"
            disabled={deleting}
            onClick={() => dialog.current?.close()}
          >
            Keep guest
          </button>
          <button
            className={`button ${styles.danger}`}
            type="button"
            disabled={deleting}
            onClick={remove}
          >
            {deleting ? "Deleting…" : "Delete guest"}
          </button>
        </div>
        <p role="alert" className={styles.error}>
          {message}
        </p>
      </dialog>
    </>
  );
}
