import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { getRsvpSummary } from "@/modules/guests/server/invitation.service";
import { dataResponse, errorResponse } from "@/server/http/responses";
export async function GET() {
  try {
    return dataResponse(
      await getRsvpSummary((await cookies()).get(SESSION_COOKIE)?.value),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
