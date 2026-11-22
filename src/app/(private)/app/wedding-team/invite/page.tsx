import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { InviteForm } from "@/modules/team/components/invite-form";
import styles from "@/modules/team/components/team.module.css";
import { getAdminWorkspace } from "@/modules/team/server/team.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
export const metadata: Metadata = {
  title: "Invite a team member | Marry Mint",
};
export default async function InvitePage() {
  const { user, wedding } = await getAdminWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={wedding}
      userName={user.name}
      activeSection="wedding-team"
    >
      <div className={styles.formWrap}>
        <a className={styles.back} href="/app/wedding-team">
          ← Back to Wedding Team
        </a>
        <header className={styles.heading}>
          <div>
            <h1>Invite a team member</h1>
            <p>Send a private link to join your wedding workspace.</p>
          </div>
        </header>
        <InviteForm key={wedding.id} weddingId={wedding.id} />
      </div>
    </WorkspaceShell>
  );
}
