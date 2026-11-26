import type { EventDetails } from "../contracts";
import { EVENT_TIME_ZONE, formatEventDate, formatEventTime } from "../time";
import { WorkspaceIcon } from "@/modules/weddings/components/workspace-icon";
import styles from "./events.module.css";

const shortDate = new Intl.DateTimeFormat("en-IN", {
  timeZone: EVENT_TIME_ZONE,
  day: "numeric",
  month: "short",
});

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
      {events.map((event, index) => (
        <li key={event.id}>
          <a href={`/app/events/${event.id}/edit`}>
            {index > 0 && (
              <span className={styles.eventDateTile} aria-hidden="true">
                {shortDate.format(new Date(event.startsAt))}
              </span>
            )}
            <div className={styles.eventPreview}>
              {index === 0 && (
                <span className={styles.nextCelebration}>Next celebration</span>
              )}
              <h3>{event.name}</h3>
              <p>
                <time dateTime={event.startsAt}>
                  {formatEventDate(event.startsAt)} ·{" "}
                  {formatEventTime(event.startsAt)} IST
                </time>
              </p>
              {(event.venueName || event.address) && (
                <p>{event.venueName || event.address}</p>
              )}
              {event.dressCode && <p>Dress code · {event.dressCode}</p>}
            </div>
            <WorkspaceIcon name="arrow" />
          </a>
        </li>
      ))}
    </ol>
  );
}
