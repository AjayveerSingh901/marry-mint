import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { RevokeButton } from "@/modules/team/components/revoke-button";
import { MemberActions } from "@/modules/team/components/member-actions";
import styles from "@/modules/team/components/team.module.css";
import { roleLabels } from "@/modules/team/contracts";
import { getTeamView, teamPage } from "@/modules/team/server/team.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
export const metadata: Metadata = { title: "Wedding Team | Marry Mint" };
const date = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});
export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const view = await getTeamView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    teamPage((await searchParams).page),
  ).catch(eventPageError);
  const pending = view.pending;
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="wedding-team"
    >
      <header className={styles.heading}>
        <div>
          <h1>Wedding team</h1>
          <p>See who can access your wedding workspace.</p>
        </div>
        {pending && (
          <a className="button button-primary" href="/app/wedding-team/invite">
            + Invite member
          </a>
        )}
      </header>
      <dl className={styles.totals}>
        <div>
          <dt>Current members</dt>
          <dd>{view.members.length}</dd>
        </div>
        {pending && (
          <div>
            <dt>Pending invitations</dt>
            <dd>{pending.pagination.total}</dd>
          </div>
        )}
        <div>
          <dt>Your role</dt>
          <dd>{view.wedding.role === "ADMIN" ? "Admin" : "Manager"}</dd>
        </div>
      </dl>
      <section className={styles.card}>
        <h2>Current members</h2>
        <ul className={styles.list}>
          {view.members.map((member) => (
            <li className={styles.row} key={member.membershipId}>
              <div className={styles.identity}>
                <strong>
                  {member.user.name}
                  {member.user.id === view.user.id ? " (you)" : ""}
                </strong>
                <span>{member.user.email}</span>
              </div>
              <span className={styles.badge}>{roleLabels[member.role]}</span>
              {member.isCreator && (
                <span className={styles.badge}>Wedding creator</span>
              )}
              {pending && !member.isCreator && (
                <MemberActions
                  id={member.membershipId}
                  name={member.user.name}
                  role={member.role}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
      {pending && (
        <section className={styles.card}>
          <h2>Pending invitations</h2>
          {pending.data.length ? (
            <ul className={styles.list}>
              {pending.data.map((invite) => (
                <li className={styles.row} key={invite.id}>
                  <div className={styles.identity}>
                    <strong>{invite.email}</strong>
                    <span>
                      Expires{" "}
                      <time dateTime={invite.expiresAt}>
                        {date.format(new Date(invite.expiresAt))}
                      </time>
                    </span>
                  </div>
                  <span className={styles.badge}>
                    {roleLabels[invite.role]}
                  </span>
                  <RevokeButton id={invite.id} email={invite.email} />
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {pending.pagination.total
                ? "There are no pending invitations on this page."
                : "No pending invitations."}
            </p>
          )}
          {(pending.pagination.totalPages > 1 ||
            pending.pagination.page > 1) && (
            <nav
              className={styles.actions}
              aria-label="Pending invitation pages"
            >
              {pending.pagination.page > 1 && (
                <a
                  className="button button-text"
                  href={`?page=${Math.min(pending.pagination.page - 1, Math.max(1, pending.pagination.totalPages))}`}
                >
                  Previous
                </a>
              )}
              {pending.pagination.page <= pending.pagination.totalPages && (
                <span>
                  Page {pending.pagination.page} of{" "}
                  {pending.pagination.totalPages}
                </span>
              )}
              {pending.pagination.page < pending.pagination.totalPages && (
                <a
                  className="button button-text"
                  href={`?page=${pending.pagination.page + 1}`}
                >
                  Next
                </a>
              )}
            </nav>
          )}
        </section>
      )}
    </WorkspaceShell>
  );
}
