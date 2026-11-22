import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  createGuest,
  getGuestList,
} from "@/modules/guests/server/guest.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  try {
    return Response.json(
      await getGuestList(
        (await cookies()).get(SESSION_COOKIE)?.value,
        Object.fromEntries(new URL(request.url).searchParams),
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request, 8 * 1024);
    return dataResponse(
      await createGuest((await cookies()).get(SESSION_COOKIE)?.value, input),
      { headers, status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
