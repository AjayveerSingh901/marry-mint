import "server-only";
import { countPendingGuestPhotos } from "@/modules/gallery/server/gallery.service";
import { overdueTasksForWedding } from "@/modules/tasks/server/task.repository";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";

export async function getNotificationsView(session: string | undefined) {
  const { user, wedding } = await getPlanningWorkspace(session);
  const [tasks, pendingGuestPhotos] = await Promise.all([
    overdueTasksForWedding(wedding.id, wedding.timeZone),
    wedding.role === "ADMIN" ? countPendingGuestPhotos(wedding.id) : null,
  ]);
  return { user, wedding, tasks, pendingGuestPhotos };
}
