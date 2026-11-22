"use client";

import { useRef, useState } from "react";
import styles from "./signup.module.css";

export function SignoutButton({
  destination = "/login",
  label = "Sign out",
}: { destination?: string; label?: string } = {}) {
  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function signOut() {
    if (pending.current) return;
    pending.current = true;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        referrer: "",
        referrerPolicy: "origin",
      });
      if (response.ok || response.status === 401) {
        window.location.replace(destination);
        return;
      }
      setMessage("We couldn’t sign you out. Please try again.");
    } catch {
      setMessage("Check your connection and try signing out again.");
    }
    pending.current = false;
    setSubmitting(false);
  }

  return (
    <div>
      <button
        type="button"
        className="button button-text"
        disabled={submitting}
        onClick={signOut}
      >
        {submitting ? "Signing out…" : label}
      </button>
      <p className={styles.formMessage} role="status">
        {message}
      </p>
    </div>
  );
}
