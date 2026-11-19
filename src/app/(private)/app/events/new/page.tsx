import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { EventForm } from "@/modules/events/components/event-form";
import { getEventWorkspace } from "@/modules/events/server/event.service";
import { eventPageError } from "@/modules/events/server/page-error";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import styles from "@/modules/events/components/events.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Add event | Marry Mint" };

export default async function AddEventPage() {
  const view = await getEventWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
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
          <h1>Add event</h1>
          <p>Start with a name, date, and time for your celebration.</p>
        </div>
      </div>
      <EventForm
        key={view.wedding.id}
        weddingId={view.wedding.id}
        defaultDate={view.wedding.weddingDate}
      />
    </WorkspaceShell>
  );
}
