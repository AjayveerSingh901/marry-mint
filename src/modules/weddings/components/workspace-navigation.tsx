import Link from "next/link";
import { WorkspaceIcon, type WorkspaceIconName } from "./workspace-icon";
import styles from "./workspace.module.css";

export const workspaceSections = [
  { slug: "dashboard", label: "Dashboard", icon: "dashboard" },
  { slug: "events", label: "Events", icon: "events" },
  { slug: "tasks", label: "Tasks", icon: "tasks" },
  { slug: "guests", label: "Guests", icon: "guests" },
  {
    slug: "invitations-rsvp",
    label: "Invitations & RSVP",
    icon: "invitations",
  },
  { slug: "wedding-team", label: "Wedding Team", icon: "team" },
  { slug: "vendors", label: "Vendors", icon: "vendors" },
  { slug: "expenses", label: "Expenses", icon: "expenses" },
  { slug: "wedding-website", label: "Wedding Website", icon: "website" },
  { slug: "gallery", label: "Gallery", icon: "gallery" },
  { slug: "live-wedding", label: "Live Wedding", icon: "live" },
  { slug: "notifications", label: "Notifications", icon: "notifications" },
  { slug: "settings", label: "Settings", icon: "settings" },
] as const satisfies ReadonlyArray<{
  slug: string;
  label: string;
  icon: WorkspaceIconName;
}>;

export type WorkspaceSection = (typeof workspaceSections)[number]["slug"];

const navigationSections = workspaceSections.filter(
  (section) =>
    section.slug !== "wedding-website" && section.slug !== "notifications",
);

export function WorkspaceNavigation({
  activeSection,
  onNavigate,
}: {
  activeSection: WorkspaceSection;
  onNavigate?: () => void;
}) {
  return (
    <nav className={styles.navigation} aria-label="Wedding workspace">
      {navigationSections.map((section) => (
        <Link
          key={section.slug}
          href={section.slug === "dashboard" ? "/app" : `/app/${section.slug}`}
          prefetch={false}
          className={styles.navLink}
          data-section={section.slug}
          aria-current={section.slug === activeSection ? "page" : undefined}
          onClick={onNavigate}
        >
          <WorkspaceIcon name={section.icon} />
          <span>{section.label}</span>
        </Link>
      ))}
    </nav>
  );
}
