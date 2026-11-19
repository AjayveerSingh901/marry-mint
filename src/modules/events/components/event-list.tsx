import type { EventDetails } from "../contracts";
import { eventLocalParts, formatEventDate, formatEventTime } from "../time";
import { ArchiveEventButton } from "./archive-event-button";
import styles from "./events.module.css";

export function EventList({ events }: { events: EventDetails[] }) {
  const groups = new Map<string, EventDetails[]>();
  for (const event of events) {
    const date = eventLocalParts(event.startsAt).date;
    const group = groups.get(date) ?? [];
    group.push(event);
    groups.set(date, group);
  }
  return (
    <div className={styles.overview}>
      <div className={styles.heading}>
        <div>
          <h1>Wedding events</h1>
          <p>Bring every celebration into one shared itinerary.</p>
        </div>
        <a className="button button-primary" href="/app/events/new">
          + Add event
        </a>
      </div>
      <p className={styles.timeHint}>All times are in Indian Standard Time.</p>
      {events.length === 0 ? (
        <section className={styles.empty}>
          <h2>Your celebrations start here.</h2>
          <p>Add your first event to begin your wedding itinerary.</p>
          <a className="button button-primary" href="/app/events/new">
            Add your first event
          </a>
        </section>
      ) : (
        Array.from(groups.entries()).map(([date, group]) => (
          <section
            key={date}
            className={styles.dayGroup}
            aria-label={formatEventDate(group[0].startsAt)}
          >
            <div className={styles.dayHeading}>
              <h2>{formatEventDate(group[0].startsAt)}</h2>
              <span>
                {group.length} {group.length === 1 ? "event" : "events"}
              </span>
            </div>
            {group.map((event) => (
              <article key={event.id} className={styles.eventCard}>
                <div className={styles.eventInformation}>
                  <div className={styles.eventMeta}>
                    {event.type && (
                      <span className={styles.typeTag}>{event.type}</span>
                    )}
                    <p>
                      <time dateTime={event.startsAt}>
                        {formatEventTime(event.startsAt)}
                      </time>
                      {event.endsAt && (
                        <>
                          {" "}
                          –{" "}
                          <time dateTime={event.endsAt}>
                            {eventLocalParts(event.endsAt).date !== date &&
                              `${formatEventDate(event.endsAt)}, `}
                            {formatEventTime(event.endsAt)}
                          </time>
                        </>
                      )}
                    </p>
                  </div>
                  <h3>
                    <a href={`/app/events/${event.id}/edit`}>{event.name}</a>
                  </h3>
                  {event.venueName && (
                    <p className={styles.venue}>{event.venueName}</p>
                  )}
                  {event.address && <p>{event.address}</p>}
                  {event.description && (
                    <p className={styles.description}>{event.description}</p>
                  )}
                  {event.dressCode && (
                    <p>
                      <strong>Dress code</strong> · {event.dressCode}
                    </p>
                  )}
                </div>
                <div className={styles.cardActions}>
                  <a
                    className="button button-text"
                    href={`/app/events/${event.id}/edit`}
                  >
                    View / Edit
                  </a>
                  <ArchiveEventButton event={event} />
                </div>
              </article>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
