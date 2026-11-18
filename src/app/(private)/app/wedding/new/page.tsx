import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { WeddingForm } from "@/modules/weddings/components/wedding-form";
import { WeddingShell } from "@/modules/weddings/components/wedding-shell";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import styles from "@/modules/weddings/components/wedding.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Create your wedding | Marry Mint" };

export default async function CreateWeddingPage() {
  const workspace = await getWeddingWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!workspace) redirect("/login");
  if (workspace.wedding) redirect("/app");
  return (
    <WeddingShell overview>
      <div className={styles.introduction}>
        <h1>Create your wedding</h1>
        <p>Start with a few details to bring your celebrations together.</p>
      </div>
      <WeddingForm />
    </WeddingShell>
  );
}
