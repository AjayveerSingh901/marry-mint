import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { TaskForm } from "@/modules/tasks/components/task-form";
import { DeleteTaskButton } from "@/modules/tasks/components/delete-task-button";
import { getTaskFormView } from "@/modules/tasks/server/task.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import styles from "@/modules/tasks/components/tasks.module.css";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit task | Marry Mint" };
export default async function EditTaskPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const view = await getTaskFormView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    (await params).taskId,
  ).catch(eventPageError);
  const task = view.task;
  if (!task) throw new Error("Task unavailable.");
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
          <h1>Edit task</h1>
          <p>Keep your preparation details up to date.</p>
        </div>
      </header>
      <TaskForm
        key={`${task.id}-${task.version}`}
        weddingId={view.wedding.id}
        timeZone={view.wedding.timeZone}
        events={view.events}
        task={task}
      />
      <section className={styles.deleteSection}>
        <div>
          <h2>Delete this task</h2>
          <p>
            Permanently remove this preparation from your wedding checklist.
          </p>
        </div>
        <DeleteTaskButton task={task} />
      </section>
    </WorkspaceShell>
  );
}
