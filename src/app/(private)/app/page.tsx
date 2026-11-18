import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import { WeddingOverview } from "@/modules/weddings/components/wedding-overview";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding dashboard | Marry Mint" };

export default async function WorkspacePage() {
  const workspace = await getWeddingWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!workspace) redirect("/login");
  if (!workspace.wedding) redirect("/app/wedding/new");
  return (
    <WorkspaceShell
      wedding={workspace.wedding}
      userName={workspace.user.name}
      activeSection="dashboard"
    >
      <WeddingOverview
        wedding={workspace.wedding}
        userName={workspace.user.name}
      />
    </WorkspaceShell>
  );
}
