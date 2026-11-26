import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { LiveWedding } from "@/modules/livestream/components/live-wedding";
import { getLivestreamWorkspace } from "@/modules/livestream/server/livestream.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Live Wedding | Marry Mint" };

export default async function LiveWeddingPage() {
  const { wedding, user, settings } = await getLivestreamWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={wedding}
      userName={user.name}
      activeSection="live-wedding"
    >
      <LiveWedding key={wedding.id} weddingId={wedding.id} initial={settings} />
    </WorkspaceShell>
  );
}
