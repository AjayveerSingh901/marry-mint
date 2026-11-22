import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { GuestList } from "@/modules/guests/components/guest-list";
import { getGuestsView } from "@/modules/guests/server/guest.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding guests | Marry Mint" };
export default async function GuestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const view = await getGuestsView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    await searchParams,
  ).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "VALIDATION_ERROR")
      redirect("/app/guests");
    return eventPageError(error);
  });
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="guests"
    >
      <GuestList
        guests={view.list.data}
        summary={view.summary}
        events={view.events}
        filters={view.filters}
        totalPages={view.list.pagination.totalPages}
      />
    </WorkspaceShell>
  );
}
