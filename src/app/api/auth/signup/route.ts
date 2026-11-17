import { NextResponse } from "next/server";
import { registerAccount } from "@/modules/auth/server/registration.service";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/modules/auth/server/session";
import { readSameOriginJson } from "@/server/http/json-request";
import { errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const result = await registerAccount(input);
    const response = NextResponse.json(
      { data: { user: result.user, hasWedding: result.hasWedding } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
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
