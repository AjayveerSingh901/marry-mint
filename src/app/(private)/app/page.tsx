import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { WeddingOverview } from "@/modules/weddings/components/wedding-overview";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { getDashboardView } from "@/modules/weddings/server/dashboard.service";
import { eventPageError } from "@/modules/events/server/page-error";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding dashboard | Marry Mint" };

export default async function WorkspacePage() {
  const workspace = await getDashboardView(
    (await cookies()).get(SESSION_COOKIE)?.value,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={workspace.wedding}
      userName={workspace.user.name}
      activeSection="dashboard"
    >
      <WeddingOverview
        wedding={workspace.wedding}
        userName={workspace.user.name}
        upcomingEvents={workspace.upcomingEvents}
        upcomingTasks={workspace.upcomingTasks}
        guestSummary={workspace.guestSummary}
        expenseSummary={workspace.expenseSummary}
      />
    </WorkspaceShell>
  );
}
