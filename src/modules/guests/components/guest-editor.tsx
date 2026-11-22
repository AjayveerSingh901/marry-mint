import type { GuestDetails, GuestEvent } from "../contracts";
import { GuestForm } from "./guest-form";
import { DeleteGuestButton } from "./delete-guest-button";
import styles from "./guests.module.css";

export function GuestEditor({
  guest,
  events,
  weddingId,
}: {
  guest?: GuestDetails;
  events: GuestEvent[];
  weddingId: string;
}) {
  return (
    <>
      <a className={styles.back} href="/app/guests">
        ← Back to wedding guests
      </a>
      <header className={styles.heading}>
        <h1>{guest ? "Edit guest group" : "Add guest"}</h1>
      </header>
      <GuestForm
        key={guest ? `${guest.id}-${guest.version}` : weddingId}
        guest={guest}
        events={events}
        weddingId={weddingId}
      />
      {guest && (
        <section className={styles.remove}>
          <h2>Remove this guest group</h2>
          <p className={styles.hint}>
            Permanently remove this group and its party limit from the guest
            list.
          </p>
          <DeleteGuestButton guest={guest} />
        </section>
      )}
    </>
  );
}
