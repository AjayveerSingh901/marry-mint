import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { legalLinks } from "@/components/legal-links";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import styles from "./settings.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Settings | Marry Mint" };

const weddingDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default async function SettingsPage() {
  const workspace = await getWeddingWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/app/wedding/new");

  const { wedding, user } = workspace;
  const isAdmin = wedding.role === "ADMIN";

  return (
    <WorkspaceShell
      wedding={wedding}
      userName={user.name}
      activeSection="settings"
    >
      <div className={styles.settings}>
        <header className={styles.heading}>
          <h1>Settings</h1>
          <p>Manage your wedding details, team access, and gallery.</p>
        </header>

        <section className={styles.card} aria-labelledby="wedding-details">
          <div className={styles.cardHeader}>
            <h2 id="wedding-details">Wedding details</h2>
            {isAdmin && (
              <a className="button button-primary" href="/app/wedding/edit">
                Edit wedding details
              </a>
            )}
          </div>
          <dl className={styles.details}>
            <div>
              <dt>Bride and groom</dt>
              <dd>
                {wedding.brideName} &amp; {wedding.groomName}
              </dd>
            </div>
            <div>
              <dt>Wedding date</dt>
              <dd>
                <time dateTime={wedding.weddingDate}>
                  {weddingDate.format(
                    new Date(`${wedding.weddingDate}T00:00:00Z`),
                  )}
                </time>
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{wedding.location.formattedAddress}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.card} aria-labelledby="wedding-team">
          <div className={styles.cardHeader}>
            <div>
              <h2 id="wedding-team">Wedding Team</h2>
              <p>
                {isAdmin
                  ? "Manage members, roles, and team invitations."
                  : "See who has access to your wedding workspace."}
              </p>
            </div>
            <a
              className={`button ${styles.sectionLink}`}
              href="/app/wedding-team"
            >
              Open Wedding Team
            </a>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="gallery">
          <div className={styles.cardHeader}>
            <div>
              <h2 id="gallery">Gallery</h2>
              <p>
                {isAdmin && wedding.isCreator
                  ? "Manage guest uploads, viewing, downloads, and photo storage."
                  : "View and download photos shared with the wedding team."}
              </p>
            </div>
            <a className={`button ${styles.sectionLink}`} href="/app/gallery">
              Open Gallery
            </a>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="settings-legal">
          <h2 id="settings-legal">Legal</h2>
          <p>Review the terms and privacy policy for Marry Mint.</p>
          <ul className={styles.legalLinks}>
            <li>
              <a href={legalLinks.terms.href}>
                <span>
                  <strong>{legalLinks.terms.label}</strong>
                  <small>Workspace rules and acceptable use</small>
                </span>
                <span aria-hidden="true">→</span>
              </a>
            </li>
            <li>
              <a href={legalLinks.privacy.href}>
                <span>
                  <strong>{legalLinks.privacy.label}</strong>
                  <small>Guest data, photos, and deletion</small>
                </span>
                <span aria-hidden="true">→</span>
              </a>
            </li>
          </ul>
        </section>
      </div>
    </WorkspaceShell>
  );
}
