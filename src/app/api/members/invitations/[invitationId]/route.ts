import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { revokeMemberInvite } from "@/modules/team/server/team.service";
import { assertSameOrigin } from "@/server/http/json-request";
import { errorResponse } from "@/server/http/responses";
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ invitationId: string }> },
) {
  try {
    assertSameOrigin(request);
    await revokeMemberInvite(
      (await cookies()).get(SESSION_COOKIE)?.value,
      (await params).invitationId,
    );
    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
