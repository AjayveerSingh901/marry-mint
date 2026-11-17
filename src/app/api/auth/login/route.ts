import { NextResponse } from "next/server";
import { loginAccount } from "@/modules/auth/server/login.service";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/modules/auth/server/session";
import { readSameOriginJson } from "@/server/http/json-request";
import { errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const result = await loginAccount(await readSameOriginJson(request));
    const response = NextResponse.json(
      { data: { user: result.user, hasWedding: result.hasWedding } },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(
      SESSION_COOKIE,
      result.token,
      sessionCookieOptions(result.expiresAt),
    );
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
