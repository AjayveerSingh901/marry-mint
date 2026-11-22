import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { WeddingForm } from "@/modules/weddings/components/wedding-form";
import { WeddingShell } from "@/modules/weddings/components/wedding-shell";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import styles from "@/modules/weddings/components/wedding.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit your wedding | Marry Mint" };

export default async function EditWeddingPage() {
  const workspace = await getWeddingWorkspace(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!workspace) redirect("/login");
  if (workspace.wedding?.role !== "ADMIN") redirect("/app");
  const wedding = workspace.wedding;
  return (
    <WeddingShell>
      <div className={styles.introduction}>
        <h1>Edit your wedding</h1>
        <p>Update the details of your celebration.</p>
      </div>
      <WeddingForm
        initialValues={{
          id: wedding.id,
          brideName: wedding.brideName,
          groomName: wedding.groomName,
          weddingDate: wedding.weddingDate,
          weddingTime: wedding.weddingTime,
          timeZone: wedding.timeZone,
          location: wedding.location,
          title: wedding.title,
          description: wedding.description,
        }}
      />
    </WeddingShell>
  );
}
