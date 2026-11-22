"use client";
import { useRef, useState } from "react";
import styles from "./team.module.css";
export function JoinButton({ token }: { token: string }) {
  const pending = useRef(false);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(false);
  async function join() {
    if (pending.current) return;
    pending.current = true;
    setJoining(true);
    setMessage("");
    try {
      const response = await fetch(`/api/member-invitations/${token}/accept`, {
        method: "POST",
        referrer: "",
        referrerPolicy: "origin",
      });
      if (response.ok) {
        window.location.replace("/app");
        return;
      }
      const body = await response.json().catch(() => null);
      setRefresh(response.status < 500);
      setMessage(
        body?.error?.message ??
          "We couldn’t confirm that you joined. Try again.",
      );
    } catch {
      setMessage("Check your connection and try again.");
    }
    pending.current = false;
    setJoining(false);
  }
  return (
    <>
      <button
        className="button button-primary"
        type="button"
        onClick={join}
        disabled={joining || refresh}
      >
        {joining ? "Joining…" : "Join wedding"}
      </button>
      <p className={styles.error} role="alert">
        {message}
      </p>
      {refresh && (
        <button
          type="button"
          className="button button-text"
          onClick={() => window.location.reload()}
        >
          Refresh invitation
        </button>
      )}
    </>
  );
}
