import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { workspaceSections } from "@/modules/weddings/components/workspace-navigation";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import styles from "@/modules/weddings/components/workspace.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding workspace | Marry Mint" };

export default async function PlanningSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const destination = workspaceSections.find(
    (item) =>
      item.slug === section &&
      item.slug !== "dashboard" &&
      item.slug !== "events" &&
      item.slug !== "tasks" &&
      item.slug !== "expenses" &&
      item.slug !== "vendors" &&
      item.slug !== "gallery" &&
      item.slug !== "settings" &&
      item.slug !== "live-wedding" &&
      item.slug !== "notifications" &&
      item.slug !== "guests" &&
      item.slug !== "wedding-team" &&
      item.slug !== "invitations-rsvp",
  );
  if (!destination) notFound();
  const workspace = await getWeddingWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/app/wedding/new");

  return (
    <WorkspaceShell
      wedding={workspace.wedding}
      userName={workspace.user.name}
      activeSection={destination.slug}
    >
      <section className={styles.placeholder} aria-labelledby="section-title">
        <span className={styles.emptyIcon}>
          <WorkspaceIcon name={destination.icon} />
        </span>
        <h1 id="section-title">{destination.label}</h1>
        <p className={styles.comingSoon}>Coming soon</p>
        <p>This section will be available in a future update.</p>
        <a className="button button-primary" href="/app">
          Return to dashboard
        </a>
      </section>
    </WorkspaceShell>
  );
}
