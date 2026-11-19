import type { EventDetails } from "../contracts";
import { formatEventDate, formatEventTime } from "../time";
import styles from "./events.module.css";

export function UpcomingEvents({ events }: { events: EventDetails[] }) {
  if (!events.length)
    return (
      <div className={styles.empty}>
        <h3>Your next celebration starts here.</h3>
        <p>Add an event to see your upcoming celebrations.</p>
        <a className="button button-primary" href="/app/events/new">
          Add event
        </a>
      </div>
    );
  return (
    <ol className={styles.upcoming}>
      {events.map((event) => (
        <li key={event.id}>
          <a href={`/app/events/${event.id}/edit`}>{event.name}</a>
          <p>
            <time dateTime={event.startsAt}>
              {formatEventDate(event.startsAt)} ·{" "}
              {formatEventTime(event.startsAt)}
            </time>
          </p>
          {event.venueName && <p>{event.venueName}</p>}
        </li>
      ))}
    </ol>
  );
}
