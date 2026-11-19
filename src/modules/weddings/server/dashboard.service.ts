import "server-only";
import { upcomingEventsForWedding } from "@/modules/events/server/event.repository";
import { upcomingTasksForWedding } from "@/modules/tasks/server/task.repository";
import { getPlanningWorkspace } from "./workspace-access";

export async function getDashboardView(
  token: string | undefined,
  now = new Date(),
) {
  const workspace = await getPlanningWorkspace(token);
  const [upcomingEvents, upcomingTasks] = await Promise.all([
    upcomingEventsForWedding(workspace.wedding.id, now),
    upcomingTasksForWedding(workspace.wedding.id),
  ]);
  return { ...workspace, upcomingEvents, upcomingTasks };
}
