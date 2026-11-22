import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { GuestEditor } from "@/modules/guests/components/guest-editor";
import { getGuestForm } from "@/modules/guests/server/guest.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit guest group | Marry Mint" };
export default async function EditGuestPage({
  params,
}: {
  params: Promise<{ guestId: string }>;
}) {
  const view = await getGuestForm(
    (await cookies()).get(SESSION_COOKIE)?.value,
    (await params).guestId,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="guests"
    >
      <GuestEditor
        weddingId={view.wedding.id}
        events={view.events}
        guest={view.guest}
      />
    </WorkspaceShell>
  );
}
