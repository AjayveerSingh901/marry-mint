import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  getPendingInvites,
  inviteMember,
  teamPage,
} from "@/modules/team/server/team.service";
import { AppError } from "@/server/http/errors";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  try {
    const page = teamPage(new URL(request.url).searchParams.get("page"));
    return Response.json(
      await getPendingInvites(
        (await cookies()).get(SESSION_COOKIE)?.value,
        page,
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request, 4096);
    return dataResponse(
      await inviteMember((await cookies()).get(SESSION_COOKIE)?.value, input),
      { status: 201, headers },
    );
  } catch (error) {
    if (
      error instanceof AppError &&
      ["EMAIL_UNAVAILABLE", "EMAIL_DELIVERY_FAILED"].includes(error.code)
    )
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status, headers },
      );
    return errorResponse(error);
  }
}
