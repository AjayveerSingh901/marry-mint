"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./recovery.module.css";
import authStyles from "./signup.module.css";

export function RecoverySkipLink() {
  return (
    <button
      type="button"
      className="skip-link"
      onClick={() => document.getElementById("recovery-content")?.focus()}
    >
      Skip to password recovery
    </button>
  );
}

export function RecoveryIntro({
  title,
  children,
  status = false,
}: {
  title: string;
  children: ReactNode;
  status?: boolean;
}) {
  return (
    <div className={styles.intro} role={status ? "status" : undefined}>
      <h1 id="recovery-title">{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function BackToSignin({ primary = false }: { primary?: boolean }) {
  return (
    <Link
      className={primary ? authStyles.submitButton : styles.back}
      href="/login"
    >
      {!primary && <span aria-hidden="true">←</span>}
      Back to sign in
    </Link>
  );
}
