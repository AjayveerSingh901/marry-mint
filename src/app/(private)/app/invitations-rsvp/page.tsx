import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { ShareInvitation } from "@/modules/guests/components/share-invitation";
import styles from "@/modules/guests/components/invitations.module.css";
import { rsvpLabels } from "@/modules/guests/contracts";
import { getInvitationsView } from "@/modules/guests/server/invitation.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { AppError } from "@/server/http/errors";

export const metadata: Metadata = { title: "Invitations & RSVP | Marry Mint" };
const base = "/app/invitations-rsvp";
const format = new Intl.NumberFormat("en-IN");
export default async function InvitationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string | string[];
    rsvpStatus?: string | string[];
    page?: string | string[];
  }>;
}) {
  const view = await getInvitationsView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    await searchParams,
  ).catch((error) => {
    if (error instanceof AppError && error.code === "VALIDATION_ERROR")
      redirect(base);
    return eventPageError(error);
  });
  const { summary, list, filters } = view;
  const filtered = Boolean(filters.search || filters.rsvpStatus);
  const pageUrl = (page: number) =>
    `${base}?${new URLSearchParams({ page: String(page), search: filters.search ?? "", rsvpStatus: filters.rsvpStatus ?? "" })}`;
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="invitations-rsvp"
    >
      <header className={styles.heading}>
        <h1>Invitations &amp; RSVP</h1>
        <p>Share private guest invitations and see who’s coming.</p>
      </header>
      <dl className={styles.stats}>
        <div>
          <dt>Pending groups</dt>
          <dd>{format.format(summary.pendingInvitations)}</dd>
        </div>
        <div>
          <dt>Attending groups</dt>
          <dd>{format.format(summary.attendingInvitations)}</dd>
        </div>
        <div>
          <dt>Declined groups</dt>
          <dd>{format.format(summary.notAttendingInvitations)}</dd>
        </div>
        <div>
          <dt>Confirmed guests</dt>
          <dd>{format.format(summary.totalPeopleAttending)}</dd>
        </div>
      </dl>
      <p className={styles.capacity}>
        <strong>Planned capacity</strong>{" "}
        {format.format(summary.plannedCapacity)} people across all group party
        limits
      </p>
      {summary.totalGuests > 0 && (
        <form className={styles.filters} action={base} method="get">
          <div>
            <label htmlFor="invite-search">Search guest groups</label>
            <input
              id="invite-search"
              type="search"
              name="search"
              maxLength={120}
              defaultValue={filters.search}
            />
          </div>
          <div>
            <label htmlFor="invite-status">RSVP status</label>
            <select
              id="invite-status"
              name="rsvpStatus"
              defaultValue={filters.rsvpStatus ?? ""}
            >
              <option value="">All</option>
              <option value="PENDING">Pending</option>
              <option value="ATTENDING">Attending</option>
              <option value="NOT_ATTENDING">Not attending</option>
            </select>
          </div>
          <button className="button button-primary" type="submit">
            Apply filters
          </button>
          {filtered && (
            <a href={base} className="button button-text">
              Clear filters
            </a>
          )}
        </form>
      )}
      {list.data.length ? (
        <ul className={styles.list}>
          {list.data.map((group) => {
            const active = group.invitedEvents.filter(
              (event) => !event.archivedAt,
            );
            return (
              <li key={group.id} className={styles.group}>
                <div className={styles.groupMain}>
                  <h2>{group.name}</h2>
                  <p>
                    Up to {format.format(group.maxGuests)}{" "}
                    {group.maxGuests === 1 ? "person" : "people"}
                    {group.attendingCount !== null &&
                      ` · ${format.format(group.attendingCount)} confirmed`}
                  </p>
                  <div className={styles.chips}>
                    {active.length ? (
                      active.map((event) => (
                        <span key={event.id}>{event.name}</span>
                      ))
                    ) : (
                      <p>No active events selected</p>
                    )}
                  </div>
                </div>
                <span className={styles.badge} data-status={group.rsvpStatus}>
                  {rsvpLabels[group.rsvpStatus]}
                </span>
                {active.length ? (
                  <ShareInvitation
                    guestId={group.id}
                    name={group.name}
                    canRemind={group.rsvpStatus === "PENDING"}
                  />
                ) : (
                  <a
                    href={`/app/guests/${group.id}/edit`}
                    className="button button-text"
                  >
                    Choose events
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <section className={styles.empty}>
          <h2>
            {summary.totalGuests === 0
              ? "No guest groups yet"
              : filtered
                ? "No matching guests"
                : "No guests on this page"}
          </h2>
          <p>
            {summary.totalGuests === 0
              ? "Add a guest group to create its invitation."
              : "Clear the filters or return to the first page."}
          </p>
          <a
            className="button button-primary"
            href={summary.totalGuests === 0 ? "/app/guests/new" : base}
          >
            {summary.totalGuests === 0
              ? "Add guest group"
              : filtered
                ? "Clear filters"
                : "Back to first page"}
          </a>
        </section>
      )}
      {(list.pagination.totalPages > 1 || filters.page > 1) && (
        <nav className={styles.actions} aria-label="Invitation pages">
          {filters.page > 1 && (
            <a
              className="button button-text"
              href={pageUrl(
                Math.min(
                  filters.page - 1,
                  Math.max(1, list.pagination.totalPages),
                ),
              )}
            >
              Previous
            </a>
          )}
          {filters.page <= list.pagination.totalPages && (
            <span>
              Page {filters.page} of {list.pagination.totalPages}
            </span>
          )}
          {filters.page < list.pagination.totalPages && (
            <a className="button button-text" href={pageUrl(filters.page + 1)}>
              Next
            </a>
          )}
        </nav>
      )}
    </WorkspaceShell>
  );
}
