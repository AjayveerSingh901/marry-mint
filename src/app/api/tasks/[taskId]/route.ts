import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  deleteTask,
  getTask,
  updateTask,
} from "@/modules/tasks/server/task.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
type Context = { params: Promise<{ taskId: string }> };
export async function GET(_request: Request, context: Context) {
  try {
    return dataResponse(
      await getTask(
        (await cookies()).get(SESSION_COOKIE)?.value,
        (await context.params).taskId,
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    const input = await readSameOriginJson(request);
    return dataResponse(
      await updateTask(
        (await cookies()).get(SESSION_COOKIE)?.value,
        (await context.params).taskId,
        input,
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const input = await readSameOriginJson(request);
    await deleteTask(
      (await cookies()).get(SESSION_COOKIE)?.value,
      (await context.params).taskId,
      input,
    );
    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
