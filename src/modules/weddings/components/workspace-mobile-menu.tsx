"use client";

import { useEffect, useId, useRef } from "react";
import { Brand } from "@/components/brand";
import { WorkspaceIcon } from "./workspace-icon";
import {
  WorkspaceNavigation,
  type WorkspaceSection,
} from "./workspace-navigation";
import styles from "./workspace.module.css";

export function WorkspaceMobileMenu({
  activeSection,
}: {
  activeSection: WorkspaceSection;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    function closeOnDesktop() {
      if (desktop.matches) dialog.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <button
        type="button"
        className={styles.menuButton}
        aria-label="Open wedding navigation"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          closeButton.current?.focus();
        }}
      >
        <WorkspaceIcon name="menu" />
      </button>
      <dialog ref={dialog} className={styles.drawer} aria-labelledby={titleId}>
        <div className={styles.drawerHeader}>
          <Brand />
          <button
            ref={closeButton}
            type="button"
            className={styles.iconButton}
            aria-label="Close wedding navigation"
            onClick={() => dialog.current?.close()}
          >
            <WorkspaceIcon name="close" />
          </button>
        </div>
        <h2 id={titleId} className="sr-only">
          Wedding navigation
        </h2>
        <WorkspaceNavigation
          activeSection={activeSection}
          onNavigate={() => dialog.current?.close()}
        />
      </dialog>
    </>
  );
}
