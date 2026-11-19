import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppError } from "@/server/http/errors";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { TaskList } from "@/modules/tasks/components/task-list";
import { getTasksView } from "@/modules/tasks/server/task.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Wedding tasks | Marry Mint" };
export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const view = await getTasksView(
    (await cookies()).get(SESSION_COOKIE)?.value,
    await searchParams,
  ).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "VALIDATION_ERROR")
      redirect("/app/tasks");
    return eventPageError(error);
  });
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="tasks"
    >
      <TaskList
        tasks={view.tasks}
        counts={view.counts}
        pagination={view.pagination}
        filters={view.filters}
        timeZone={view.wedding.timeZone}
      />
    </WorkspaceShell>
  );
}
