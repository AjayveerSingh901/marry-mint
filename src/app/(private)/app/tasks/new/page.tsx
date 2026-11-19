import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { TaskForm } from "@/modules/tasks/components/task-form";
import { getTaskFormView } from "@/modules/tasks/server/task.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import styles from "@/modules/tasks/components/tasks.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Add task | Marry Mint" };
export default async function NewTaskPage() {
  const view = await getTaskFormView(
    (await cookies()).get(SESSION_COOKIE)?.value,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="tasks"
    >
      <a className={styles.back} href="/app/tasks">
        ← Back to wedding tasks
      </a>
      <header className={styles.heading}>
        <div>
          <h1>Add task</h1>
          <p>A little preparation for your celebration.</p>
        </div>
      </header>
      <TaskForm
        key={view.wedding.id}
        weddingId={view.wedding.id}
        timeZone={view.wedding.timeZone}
        events={view.events}
      />
    </WorkspaceShell>
  );
}
