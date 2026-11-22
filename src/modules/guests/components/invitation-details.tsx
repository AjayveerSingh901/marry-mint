import {
  eventLocalParts,
  formatEventDate,
  formatEventTime,
} from "@/modules/events/time";
import type { PublicInvitation } from "../invitation-contracts";
import styles from "./invitations.module.css";

export function InvitationDetails({ invite }: { invite: PublicInvitation }) {
  return (
    <>
      <header className={styles.cover}>
        <span className={styles.flourish} aria-hidden="true">
          ❧
        </span>
        <p>{invite.wedding.title || "Wedding invitation"}</p>
        <h1>
          {invite.wedding.brideName} &amp; {invite.wedding.groomName}
        </h1>
        <p>
          {new Intl.DateTimeFormat("en-IN", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(`${invite.wedding.weddingDate}T00:00:00Z`))}
          {invite.wedding.location && ` · ${invite.wedding.location}`}
        </p>
      </header>
      <div className={styles.welcome}>
        <h2>Dear {invite.guest.name},</h2>
        <p>We’d love for you to celebrate our wedding with us.</p>
      </div>
      <section aria-labelledby="ceremonies">
        <h2 id="ceremonies">Your invited events</h2>
        <ul className={styles.eventList}>
          {invite.events.map((event, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Static event cards omit internal IDs and can have identical public details.
            <li key={`${event.name}-${event.startsAt}-${index}`}>
              <h3>{event.name}</h3>
              <p>
                <time dateTime={event.startsAt}>
                  {formatEventDate(event.startsAt)} ·{" "}
                  {formatEventTime(event.startsAt)}
                </time>
                {event.endsAt && (
                  <>
                    {" "}
                    –{" "}
                    <time dateTime={event.endsAt}>
                      {eventLocalParts(event.startsAt).date !==
                        eventLocalParts(event.endsAt).date &&
                        `${formatEventDate(event.endsAt)} · `}
                      {formatEventTime(event.endsAt)}
                    </time>
                  </>
                )}{" "}
                IST
              </p>
              {event.venueName && (
                <p>
                  <strong>Venue</strong> {event.venueName}
                </p>
              )}
              {event.address && event.address !== event.venueName && (
                <p>{event.address}</p>
              )}
              {event.dressCode && (
                <p>
                  <strong>Dress code</strong> {event.dressCode}
                </p>
              )}
              {event.description && <p>{event.description}</p>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
