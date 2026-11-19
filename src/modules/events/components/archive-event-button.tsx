"use client";

import { useId, useRef, useState } from "react";
import type { EventDetails } from "../contracts";
import styles from "./events.module.css";

export function ArchiveEventButton({
  event,
}: {
  event: Pick<EventDetails, "id" | "name" | "version">;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const title = useId();
  const description = useId();

  async function archive() {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmation: "ARCHIVE",
          expectedVersion: event.version,
        }),
      });
      if (response.ok) {
        window.location.replace("/app/events");
        return;
      }
      setMessage(
        response.status === 409
          ? "This event changed. Reload the page before archiving."
          : response.status === 401
            ? "Your session expired. Sign in again before archiving."
            : "We couldn’t archive this event. Please try again.",
      );
    } catch {
      setMessage("Check your connection and try again.");
    }
    pending.current = false;
    setSaving(false);
  }

  return (
    <>
      <button
        type="button"
        className={styles.archiveButton}
        aria-label={`Archive ${event.name}`}
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
          cancel.current?.focus();
        }}
      >
        Archive
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={title}
        aria-describedby={description}
        onCancel={(e) => {
          if (pending.current) e.preventDefault();
        }}
      >
        <h2 id={title}>Archive “{event.name}”?</h2>
        <p id={description}>
          This event will be removed from active planning and the dashboard. Its
          saved details will be retained.
        </p>
        <div className={styles.actions}>
          <button
            ref={cancel}
            type="button"
            className="button button-text"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Keep event
          </button>
          <button
            type="button"
            className={`button ${styles.dangerButton}`}
            disabled={saving}
            onClick={archive}
          >
            {saving ? "Archiving…" : "Archive event"}
          </button>
        </div>
        <p role="alert" className={styles.error}>
          {message}
        </p>
      </dialog>
    </>
  );
}
