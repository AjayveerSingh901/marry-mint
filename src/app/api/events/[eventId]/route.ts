import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  archiveEvent,
  getEvent,
  updateEvent,
} from "@/modules/events/server/event.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
type Context = { params: Promise<{ eventId: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { eventId } = await context.params;
    const result = await getEvent(
      (await cookies()).get(SESSION_COOKIE)?.value,
      eventId,
    );
    return dataResponse(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    const input = await readSameOriginJson(request, 32 * 1024);
    const { eventId } = await context.params;
    const result = await updateEvent(
      (await cookies()).get(SESSION_COOKIE)?.value,
      eventId,
      input,
    );
    return dataResponse(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const input = await readSameOriginJson(request);
    const { eventId } = await context.params;
    const result = await archiveEvent(
      (await cookies()).get(SESSION_COOKIE)?.value,
      eventId,
      input,
    );
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
