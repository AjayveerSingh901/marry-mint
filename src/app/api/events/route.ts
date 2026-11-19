import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { createEvent, listEvents } from "@/modules/events/server/event.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const result = await listEvents(
      (await cookies()).get(SESSION_COOKIE)?.value,
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return dataResponse(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request, 32 * 1024);
    const result = await createEvent(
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
