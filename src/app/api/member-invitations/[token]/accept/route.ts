import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { acceptMemberInvite } from "@/modules/team/server/team.service";
import { assertSameOrigin } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    assertSameOrigin(request);
    return dataResponse(
      await acceptMemberInvite(
        (await params).token,
        (await cookies()).get(SESSION_COOKIE)?.value,
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
