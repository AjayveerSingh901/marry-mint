import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  removeMember,
  updateMemberRole,
} from "@/modules/team/server/team.service";
import {
  assertSameOrigin,
  readSameOriginJson,
} from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

type Context = { params: Promise<{ membershipId: string }> };
const headers = { "Cache-Control": "no-store" };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request, 4096);
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return dataResponse(
      await updateMemberRole(token, (await params).membershipId, input),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request);
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    await removeMember(token, (await params).membershipId);
    return Response.json({ success: true }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}
