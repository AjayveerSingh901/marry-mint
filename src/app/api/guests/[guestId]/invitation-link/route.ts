import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { getGuestInvitationLink } from "@/modules/guests/server/invitation.service";
import { dataResponse, errorResponse } from "@/server/http/responses";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ guestId: string }> },
) {
  try {
    const session = (await cookies()).get(SESSION_COOKIE)?.value;
    const { guestId } = await params;
    const result = await getGuestInvitationLink(session, guestId);
    const headers = {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    };
    return dataResponse(result, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}
