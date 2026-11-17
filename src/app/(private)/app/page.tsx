import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ComingSoonButton } from "@/components/coming-soon-button";
import { AuthShell } from "@/modules/auth/components/auth-shell";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import { getSessionUser, SESSION_COOKIE } from "@/modules/auth/server/session";
import styles from "@/modules/auth/components/signup.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = {
  title: "Your wedding workspace | Marry Mint",
};

export default async function WorkspacePage() {
  const user = await getSessionUser(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!user) redirect("/login");
  return (
    <AuthShell contentId="workspace-content" skipLabel="Skip to wedding setup">
      <section className={styles.formCard} aria-labelledby="workspace-title">
        <div className={styles.introduction}>
          <p className={styles.edition}>Welcome, {user.name}</p>
          <h1 id="workspace-title">Let’s plan your wedding</h1>
          <p>
            You’re signed in as {user.email}. Your wedding workspace starts
            here.
          </p>
        </div>
        <div className={styles.setupChoices}>
          <article>
            <h2>Create a wedding</h2>
            <p>
              Bring your celebrations, family, and plans into one shared
              workspace.
            </p>
            <ComingSoonButton
              className="button button-primary"
              feature="Wedding creation"
            >
              Create a wedding
            </ComingSoonButton>
          </article>
          <article>
            <h2>Join a wedding</h2>
            <p>
              Join your family’s workspace through a member invitation. Wedding
              setup and invitations are the next feature.
            </p>
            <ComingSoonButton
              className="button button-text"
              feature="Wedding invitations"
            >
              Join a wedding
            </ComingSoonButton>
          </article>
        </div>
        <SignoutButton />
      </section>
    </AuthShell>
  );
}
