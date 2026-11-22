import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { InvitationView } from "@/modules/guests/components/invitation-view";
import styles from "@/modules/guests/components/invitations.module.css";
import { unavailableInvitation } from "@/modules/guests/invitation-contracts";
import { getPublicInvitation } from "@/modules/guests/server/invitation.service";
import { AppError } from "@/server/http/errors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Wedding invitation | Marry Mint",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
async function loadInvitation(token: string) {
  try {
    return await getPublicInvitation(token);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}
export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await loadInvitation(token);
  return (
    <main className={styles.publicPage}>
      <Brand />
      {!invite ? (
        <section className={styles.paper}>
          <h1>Invitation unavailable</h1>
          <p>{unavailableInvitation}</p>
        </section>
      ) : (
        <InvitationView key={token} initialInvitation={invite} token={token} />
      )}
    </main>
  );
}
