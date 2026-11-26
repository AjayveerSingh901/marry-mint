import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import type { WeddingDetails } from "../contracts";
import { WorkspaceIcon } from "./workspace-icon";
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
        <WorkspaceNavigation activeSection={activeSection} />
      </aside>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            <WorkspaceMobileMenu activeSection={activeSection} />
            <span className={styles.topbarEmblem}>
              <WorkspaceIcon name="heart" />
            </span>
            <strong>{weddingTitle}</strong>
          </div>
          <div className={styles.accountActions}>
            <nav className={styles.topbarLinks} aria-label="Quick navigation">
              <a className={styles.homeLink} href="/">
                Home
              </a>
              <Link
                href="/app/notifications"
                prefetch={false}
                className={styles.notificationsLink}
                aria-label="Notifications"
                title="Notifications"
                aria-current={
                  activeSection === "notifications" ? "page" : undefined
                }
              >
                <WorkspaceIcon name="notifications" />
              </Link>
            </nav>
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
