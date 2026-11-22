"use client";
import { useId, useRef, useState } from "react";
import styles from "./team.module.css";
export function RevokeButton({ id, email }: { id: string; email: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const title = useId();
  const description = useId();
  async function revoke() {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/members/invitations/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        window.location.reload();
        return;
      }
      const body = await response.json().catch(() => null);
      setMessage(
        body?.error?.message ?? "Couldn’t revoke this invitation. Try again.",
      );
    } catch {
      setMessage(
        "Couldn’t confirm the change. Reload the team page and check the invitation.",
      );
    }
    pending.current = false;
    setSaving(false);
  }
  return (
    <>
      <button
        type="button"
        className={styles.revoke}
        aria-label={`Revoke invitation for ${email}`}
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          keep.current?.focus();
        }}
      >
        Revoke
      </button>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby={title}
        aria-describedby={description}
        onCancel={(event) => {
          if (pending.current) event.preventDefault();
        }}
      >
        <h2 id={title}>Revoke invitation?</h2>
        <p id={description}>
          The invitation link sent to {email} will stop working immediately.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            ref={keep}
            className="button button-text"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Keep invitation
          </button>
          <button
            type="button"
            className={`button ${styles.danger}`}
            disabled={saving}
            onClick={revoke}
          >
            {saving ? "Revoking…" : "Revoke invitation"}
          </button>
        </div>
        <p className={styles.error} role="alert">
          {message}
        </p>
      </dialog>
    </>
  );
}
