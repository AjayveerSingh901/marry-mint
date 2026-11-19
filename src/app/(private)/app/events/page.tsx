import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { EventList } from "@/modules/events/components/event-list";
import { getEventsView } from "@/modules/events/server/event.service";
import { eventPageError } from "@/modules/events/server/page-error";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding events | Marry Mint" };

export default async function EventsPage() {
  const view = await getEventsView(
    (await cookies()).get(SESSION_COOKIE)?.value,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="events"
    >
      <EventList events={view.events} />
    </WorkspaceShell>
  );
}
