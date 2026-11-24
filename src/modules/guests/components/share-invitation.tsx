"use client";
import { useRef, useState } from "react";
import { InvitationReminder } from "./invitation-reminder";
import styles from "./invitations.module.css";

export function ShareInvitation({
  guestId,
  name,
  canRemind,
}: {
  guestId: string;
  name: string;
  canRemind?: boolean;
}) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState("");
  async function share(action: "copy" | "preview") {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    setFallback("");
    try {
      const response = await fetch(`/api/guests/${guestId}/invitation-link`, {
        cache: "no-store",
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || typeof body?.data?.url !== "string") {
        setMessage(
          body?.error?.message ?? "Couldn’t load the invitation link.",
        );
        return;
      }
      const url = body.data.url;
      if (action === "preview") {
        window.location.assign(url);
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        setMessage(`Invitation link copied for ${name}.`);
      } catch {
        setFallback(url);
        setMessage("Select and copy the invitation link below.");
      }
    } catch {
      setMessage(
        "Couldn’t load the link. Check your connection and try again.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <div className={styles.share}>
      <div className={styles.actions}>
        <button
          type="button"
          className="button button-text"
          disabled={busy}
          onClick={() => share("preview")}
        >
          Preview invitation
        </button>
        <button
          type="button"
          className="button button-primary"
          disabled={busy}
          onClick={() => share("copy")}
        >
          Copy link
        </button>
        {canRemind && <InvitationReminder guestId={guestId} name={name} />}
      </div>
      <p className={styles.feedback} role="status">
        {message}
      </p>
      {fallback && (
        <input
          aria-label={`Private invitation link for ${name}`}
          readOnly
          value={fallback}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
