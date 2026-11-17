import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { ComingSoonButton } from "@/components/coming-soon-button";
import { SignupEditorial } from "./signup-editorial";
import styles from "./signup.module.css";

export function AuthShell({
  children,
  contentId,
  skipLabel,
}: {
  children: ReactNode;
  contentId: string;
  skipLabel: string;
}) {
  return (
    <div className={styles.page}>
      <a href={`#${contentId}`} className="skip-link">
        {skipLabel}
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Brand />
          <a href="/" className={styles.homeLink}>
            <span aria-hidden="true">←</span>
            <span>Return to Home</span>
          </a>
        </div>
      </header>
      <main id={contentId} className={styles.main}>
        <div className={styles.columns}>
          {children}
          <SignupEditorial />
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p>© {new Date().getFullYear()} Marry Mint. All rights reserved.</p>
          <div className={styles.footerLinks}>
            <ComingSoonButton
              className={styles.textButton}
              feature="Editorial Privacy"
            >
              Editorial Privacy
            </ComingSoonButton>
            <ComingSoonButton
              className={styles.textButton}
              feature="Client Terms"
            >
              Client Terms
            </ComingSoonButton>
            <ComingSoonButton
              className={styles.textButton}
              feature="Concierge Support"
            >
              Concierge Support
            </ComingSoonButton>
          </div>
        </div>
      </footer>
    </div>
  );
}
