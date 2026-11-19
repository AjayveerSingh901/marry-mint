import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { ArchiveEventButton } from "@/modules/events/components/archive-event-button";
import { EventForm } from "@/modules/events/components/event-form";
import { getEventView } from "@/modules/events/server/event.service";
import { eventPageError } from "@/modules/events/server/page-error";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import styles from "@/modules/events/components/events.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit event | Marry Mint" };

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const view = await getEventView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    eventId,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="events"
    >
      <a className={styles.backLink} href="/app/events">
        ← Back to Wedding events
      </a>
      <div className={styles.heading}>
        <div>
          <h1>{view.event.archivedAt ? "Archived event" : "Edit event"}</h1>
          <p>{view.event.name}</p>
        </div>
      </div>
      {view.event.archivedAt ? (
        <section className={styles.empty}>
          <h2>This event has been archived.</h2>
          <p>
            Archived events are read-only and are excluded from active planning.
          </p>
          <a href="/app/events" className="button button-primary">
            Return to Events
          </a>
        </section>
      ) : (
        <>
          <EventForm
            key={view.event.id}
            weddingId={view.wedding.id}
            defaultDate={view.wedding.weddingDate}
            initialValues={view.event}
          />
          <section className={styles.archiveSection}>
            <div>
              <h2>Archive this event</h2>
              <p>
                Remove this celebration from active planning while retaining its
                details.
              </p>
            </div>
            <ArchiveEventButton event={view.event} />
          </section>
        </>
      )}
    </WorkspaceShell>
  );
}
