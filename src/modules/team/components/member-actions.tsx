"use client";

import { useId, useRef, useState } from "react";
import { roleLabels, type TeamRole } from "../contracts";
import styles from "./team.module.css";

export function MemberActions({
  id,
  name,
  role,
}: {
  id: string;
  name: string;
  role: TeamRole;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [action, setAction] = useState<"role" | "remove">("role");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const titleId = useId();
  const descriptionId = useId();
  const nextRole = role === "MANAGER" ? "ADMIN" : "MANAGER";
  const removing = action === "remove";

  function open(nextAction: "role" | "remove") {
    setAction(nextAction);
    setMessage("");
    dialog.current?.showModal();
    cancel.current?.focus();
  }

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/members/${id}`,
        removing
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ role: nextRole }),
            },
      );
      if (response.ok) {
        window.location.reload();
        return;
      }
      const body = await response.json().catch(() => null);
      setMessage(
        body?.error?.message ?? "Couldn’t update this member. Try again.",
      );
    } catch {
      setMessage(
        "Couldn’t confirm the change. Reload Wedding Team to check before retrying.",
      );
    }
    pending.current = false;
    setSaving(false);
  }

  return (
    <>
      <button
        type="button"
        className="button button-text"
        aria-label={`Change role for ${name}`}
        onClick={() => open("role")}
      >
        Change role
      </button>
      <button
        type="button"
        className={styles.revoke}
        aria-label={`Remove ${name}`}
        onClick={() => open("remove")}
      >
        Remove
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (pending.current) event.preventDefault();
        }}
      >
        <h2 id={titleId}>
          {removing
            ? `Remove ${name}?`
            : `Change ${name}’s role to ${roleLabels[nextRole]}?`}
        </h2>
        <p id={descriptionId}>
          {removing
            ? "They’ll lose access to this wedding immediately. Their Marry Mint account will still work."
            : nextRole === "ADMIN"
              ? "They’ll be able to edit wedding details and manage the wedding team."
              : "They’ll still be able to plan events, tasks, and guests. Editing wedding details and managing the team require Admin access."}
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            ref={cancel}
            className="button button-text"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`button ${removing ? styles.danger : "button-primary"}`}
            disabled={saving}
            onClick={confirm}
          >
            {saving
              ? "Saving…"
              : removing
                ? "Remove member"
                : "Confirm role change"}
          </button>
        </div>
        <p className={styles.error} role="alert">
          {message}
        </p>
      </dialog>
    </>
  );
}
