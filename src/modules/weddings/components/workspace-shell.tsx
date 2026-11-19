import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import type { WeddingDetails } from "../contracts";
import { WorkspaceMobileMenu } from "./workspace-mobile-menu";
import {
  WorkspaceNavigation,
  type WorkspaceSection,
} from "./workspace-navigation";
import styles from "./workspace.module.css";

export function WorkspaceShell({
  wedding,
  userName,
  activeSection,
  children,
}: {
  wedding: WeddingDetails;
  userName: string;
  activeSection: WorkspaceSection;
  children: ReactNode;
}) {
  const weddingTitle =
    wedding.title || `${wedding.brideName} & ${wedding.groomName}`;
  return (
    <div className={styles.page} data-section={activeSection}>
      <a className="skip-link" href="#workspace-content">
        Skip to workspace content
      </a>
      <aside className={styles.sidebar} aria-label="Wedding sidebar">
        <div className={styles.sidebarBrand}>
          <Brand />
        </div>
        <div className={styles.weddingSummary}>
          <p>Your wedding</p>
          <strong>{weddingTitle}</strong>
          <span>{wedding.location.formattedAddress}</span>
        </div>
        <WorkspaceNavigation activeSection={activeSection} />
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <WorkspaceMobileMenu activeSection={activeSection} />
            <strong>{weddingTitle}</strong>
          </div>
          <div className={styles.accountActions}>
            <a className={styles.homeLink} href="/">
              Home
            </a>
            <SignoutButton />
            <span
              role="img"
              className={styles.userAvatar}
              title={userName}
              aria-label={`Signed in as ${userName}`}
            >
              {Array.from(userName.trim())[0]?.toUpperCase()}
            </span>
          </div>
        </header>
        <main id="workspace-content" className={styles.main}>
          {children}
        </main>
        <footer className={styles.footer}>
          © {new Date().getFullYear()} Marry Mint
        </footer>
      </div>
    </div>
  );
}
