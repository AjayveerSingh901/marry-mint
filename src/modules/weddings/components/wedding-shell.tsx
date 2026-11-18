import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import styles from "./wedding.module.css";

export function WeddingShell({
  children,
  mainClassName = styles.main,
  overview = false,
}: {
  children: ReactNode;
  mainClassName?: string;
  overview?: boolean;
}) {
  return (
    <div className={styles.page}>
      <a href="#wedding-content" className="skip-link">
        Skip to wedding details
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Brand />
          <nav className={styles.navigation} aria-label="Wedding navigation">
            <a href={overview ? "/" : "/app"} className="button button-text">
              {overview ? "Return to Home" : "← Back to dashboard"}
            </a>
            <SignoutButton />
          </nav>
        </div>
      </header>
      <main id="wedding-content" className={mainClassName}>
        {children}
      </main>
      <footer className={styles.footer}>
        © {new Date().getFullYear()} Marry Mint. All rights reserved.
      </footer>
    </div>
  );
}
