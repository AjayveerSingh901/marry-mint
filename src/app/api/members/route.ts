import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { getTeamMembers } from "@/modules/team/server/team.service";
import { dataResponse, errorResponse } from "@/server/http/responses";
export async function GET() {
  try {
    return dataResponse(
      await getTeamMembers((await cookies()).get(SESSION_COOKIE)?.value),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
