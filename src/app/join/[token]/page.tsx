import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Brand } from "@/components/brand";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { JoinButton } from "@/modules/team/components/join-button";
import styles from "@/modules/team/components/team.module.css";
import { invitationAuthPath, roleLabels } from "@/modules/team/contracts";
import { viewMemberInvite } from "@/modules/team/server/team.service";
export const metadata: Metadata = {
  title: "Wedding Team invitation | Marry Mint",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
const unavailable = {
  EXPIRED: [
    "This invitation has expired",
    "Ask a wedding Admin to send a new invitation.",
  ],
  REVOKED: [
    "This invitation was canceled",
    "Ask a wedding Admin if you still need access.",
  ],
  USED: [
    "This invitation has already been used",
    "Sign in with the invited account to open your workspace.",
  ],
  UNAVAILABLE: [
    "This invitation is unavailable",
    "Check the link or ask a wedding Admin for a new invitation.",
  ],
  OTHER_WEDDING: [
    "This account already belongs to another wedding",
    "Marry Mint supports one wedding per account.",
  ],
  MEMBER: [
    "You’re already on this wedding team",
    "Open the dashboard to continue planning.",
  ],
} as const;
export default async function MemberInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const view = await viewMemberInvite(
    token,
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  const invite = view.invitation;
  const login = invitationAuthPath("/login", token);
  return (
    <main className={styles.invitePage}>
      <Brand />
      {invite ? (
        <section className={styles.recipient}>
          <h1>
            Join {invite.wedding.brideName} &amp; {invite.wedding.groomName}’s
            wedding team
          </h1>
          <p>
            {new Intl.DateTimeFormat("en-IN", {
              dateStyle: "long",
              timeZone: "UTC",
            }).format(new Date(`${invite.wedding.weddingDate}T00:00:00Z`))}
          </p>
          <span className={styles.badge}>{roleLabels[invite.role]}</span>
          <p>
            {invite.role === "ADMIN"
              ? "Help plan the wedding and manage team invitations."
              : "Help plan the wedding alongside the team."}
          </p>
          <p>
            Invited email <strong>{invite.email}</strong>
          </p>
          <div className={styles.actions}>
            {view.state === "EMAIL_MISMATCH" ? (
              <div>
                <h2>Use the invited email address</h2>
                <p>You’re signed in with a different email.</p>
                <SignoutButton destination={login} label="Switch account" />
              </div>
            ) : view.signedIn ? (
              <div>
                <JoinButton token={token} />
              </div>
            ) : (
              <>
                <a className="button button-primary" href={login}>
                  Sign in
                </a>
                <a
                  className="button button-text"
                  href={invitationAuthPath("/signup", token)}
                >
                  Create account
                </a>
              </>
            )}
          </div>
        </section>
      ) : (
        <section className={styles.recipient}>
          <h1>
            {unavailable[view.state as keyof typeof unavailable]?.[0] ??
              unavailable.UNAVAILABLE[0]}
          </h1>
          <p>
            {unavailable[view.state as keyof typeof unavailable]?.[1] ??
              unavailable.UNAVAILABLE[1]}
          </p>
          <div className={styles.actions}>
            {(view.state === "MEMBER" || view.state === "OTHER_WEDDING") && (
              <a className="button button-primary" href="/app">
                Open dashboard
              </a>
            )}
            {view.state === "USED" && !view.signedIn && (
              <a className="button button-primary" href={login}>
                Sign in
              </a>
            )}
            <a className="button button-text" href="/">
              Return home
            </a>
          </div>
        </section>
      )}
    </main>
  );
}
