import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { createTask, getTasksView } from "@/modules/tasks/server/task.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const view = await getTasksView(
      (await cookies()).get(SESSION_COOKIE)?.value,
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json(
      { data: view.tasks, pagination: view.pagination, counts: view.counts },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const result = await createTask(
      (await cookies()).get(SESSION_COOKIE)?.value,
      input,
    );
    return dataResponse(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
