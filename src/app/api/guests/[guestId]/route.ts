import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  deleteGuest,
  getGuest,
  updateGuest,
} from "@/modules/guests/server/guest.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
type Context = { params: Promise<{ guestId: string }> };
const headers = { "Cache-Control": "no-store" };
export async function GET(_request: Request, { params }: Context) {
  try {
    return dataResponse(
      await getGuest(
        (await cookies()).get(SESSION_COOKIE)?.value,
        (await params).guestId,
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function PATCH(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request, 8 * 1024);
    return dataResponse(
      await updateGuest(
        (await cookies()).get(SESSION_COOKIE)?.value,
        (await params).guestId,
        input,
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function DELETE(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request, 8 * 1024);
    await deleteGuest(
      (await cookies()).get(SESSION_COOKIE)?.value,
      (await params).guestId,
      input,
    );
    return Response.json({ success: true }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}
