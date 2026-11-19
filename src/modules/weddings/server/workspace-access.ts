import "server-only";
import { AppError } from "@/server/http/errors";
import { getWeddingWorkspace } from "./wedding.service";

export async function getPlanningWorkspace(token: string | undefined) {
  const workspace = await getWeddingWorkspace(token);
  if (!workspace) throw new AppError("UNAUTHORIZED", "Please sign in.", 401);
  if (!workspace.wedding)
    throw new AppError("NO_WEDDING", "Create a wedding before planning.", 409);
  if (!["ADMIN", "MANAGER"].includes(workspace.wedding.role))
    throw new AppError("FORBIDDEN", "Wedding access is required.", 403);
  return { user: workspace.user, wedding: workspace.wedding };
}
