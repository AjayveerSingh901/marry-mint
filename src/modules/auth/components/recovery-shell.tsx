import type { ReactNode } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { RecoverySkipLink } from "./recovery-content";
import styles from "./recovery.module.css";

export function RecoveryShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <RecoverySkipLink />
      <header className={styles.header}>
        <Brand />
        <Link href="/" className={styles.home}>
          Return to Home
        </Link>
      </header>
      <main id="recovery-content" className={styles.main} tabIndex={-1}>
        <section className={styles.card} aria-labelledby="recovery-title">
          {children}
        </section>
      </main>
      <footer className={styles.footer}>
        © {new Date().getFullYear()} Marry Mint
      </footer>
    </div>
  );
}
