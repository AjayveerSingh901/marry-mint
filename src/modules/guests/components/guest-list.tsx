import {
  rsvpLabels,
  type GuestDetails,
  type GuestEvent,
  type GuestFilters,
  type GuestSummary,
} from "../contracts";
import { GuestTotals } from "./guest-summary";
import styles from "./guests.module.css";

export function GuestList({
  guests,
  summary,
  events,
  filters,
  totalPages,
}: {
  guests: GuestDetails[];
  summary: GuestSummary;
  events: GuestEvent[];
  filters: GuestFilters;
  totalPages: number;
}) {
  const href = (page: number) => {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(filters.limit),
    });
    for (const key of [
      "search",
      "eventId",
      "rsvpStatus",
      "invitationSent",
    ] as const) {
      const value = filters[key];
      if (value) query.set(key, value);
    }
    return `/app/guests?${query}`;
  };
  const filtered = Boolean(
    filters.search ||
    filters.eventId ||
    filters.rsvpStatus ||
    filters.invitationSent,
  );
  return (
    <>
      <header className={styles.heading}>
        <h1>Wedding guests</h1>
        <a className="button button-primary" href="/app/guests/new">
          + Add guest
        </a>
      </header>
      <GuestTotals {...summary} />
      <form className={styles.filters} action="/app/guests" method="get">
        <div>
          <label htmlFor="guest-search">Search guests</label>
          <input
            id="guest-search"
            name="search"
            type="search"
            defaultValue={filters.search}
            maxLength={120}
            placeholder="Name, email, or phone"
          />
        </div>
        <div>
          <label htmlFor="event-filter">Wedding event</label>
          <select
            id="event-filter"
            name="eventId"
            defaultValue={filters.eventId ?? ""}
          >
            <option value="">All events</option>
            {filters.eventId &&
              !events.some((event) => event.id === filters.eventId) && (
                <option value={filters.eventId}>Unavailable event</option>
              )}
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rsvp-filter">RSVP status</label>
          <select
            id="rsvp-filter"
            name="rsvpStatus"
            defaultValue={filters.rsvpStatus ?? ""}
          >
            <option value="">All statuses</option>
            {Object.entries(rsvpLabels).map(([status, label]) => (
              <option key={status} value={status}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="button button-primary">
          Apply filters
        </button>
        {filtered && (
          <a className="button button-text" href="/app/guests">
            Clear filters
          </a>
        )}
      </form>
      {guests.length ? (
        <ul className={styles.list}>
          {guests.map((guest) => (
            <li className={styles.row} key={guest.id}>
              <span className={styles.initial} aria-hidden="true">
                {Array.from(guest.name)[0]?.toUpperCase()}
              </span>
              <div className={styles.person}>
                <h2>{guest.name}</h2>
                <p>
                  Up to {guest.maxGuests.toLocaleString("en-IN")}{" "}
                  {guest.maxGuests === 1 ? "person" : "people"}
                </p>
                {(guest.email || guest.phone) && (
                  <p className={styles.contact}>
                    {[guest.email, guest.phone].filter(Boolean).join(" · ")}
                  </p>
                )}
                <div className={styles.chips}>
                  {guest.invitedEvents.map((event) => (
                    <span key={event.id}>
                      {event.name}
                      {event.archivedAt ? " (archived)" : ""}
                    </span>
                  ))}
                  {guest.invitedEvents.length <
                    guest.invitedEventIds.length && (
                    <span>Unavailable event</span>
                  )}
                  {!guest.invitedEventIds.length && <p>No events selected</p>}
                </div>
              </div>
              <span className={styles.status}>
                {rsvpLabels[guest.rsvpStatus]}
              </span>
              <a
                className="button button-text"
                href={`/app/guests/${guest.id}/edit`}
                aria-label={`Edit ${guest.name}`}
              >
                Edit
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <h2>
            {filtered
              ? "No guests match these filters"
              : filters.page > 1
                ? "No guests on this page"
                : "No wedding guests yet"}
          </h2>
          <p>
            {filtered
              ? "Try a different name or clear the filters."
              : filters.page > 1
                ? "Return to the first page to see your guest list."
                : "Add a family, couple, or individual to start your guest list."}
          </p>
          <a
            className="button button-primary"
            href={
              filtered || filters.page > 1 ? "/app/guests" : "/app/guests/new"
            }
          >
            {filtered
              ? "Clear filters"
              : filters.page > 1
                ? "View guest list"
                : "Add your first guest"}
          </a>
        </section>
      )}
      {(totalPages > 1 || filters.page > 1) && (
        <nav className={styles.pagination} aria-label="Guest list pages">
          {filters.page > 1 && (
            <a
              className="button button-text"
              href={href(Math.min(filters.page - 1, Math.max(1, totalPages)))}
            >
              Previous
            </a>
          )}
          {filters.page <= totalPages && (
            <span>
              Page {filters.page} of {totalPages}
            </span>
          )}
          {filters.page < totalPages && (
            <a className="button button-text" href={href(filters.page + 1)}>
              Next
            </a>
          )}
        </nav>
      )}
    </>
  );
}
