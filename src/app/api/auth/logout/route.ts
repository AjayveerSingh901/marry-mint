import { NextRequest, NextResponse } from "next/server";
import { logoutSession } from "@/modules/auth/server/logout.service";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/modules/auth/server/session";
import { assertSameOrigin } from "@/server/http/json-request";
import { errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = new NextRequest(request).cookies.get(SESSION_COOKIE)?.value;
    const authenticated = await logoutSession(token);
    const response = NextResponse.json(
      authenticated
        ? { success: true }
        : { error: { code: "UNAUTHORIZED", message: "Please sign in." } },
      {
        status: authenticated ? 200 : 401,
        headers: { "Cache-Control": "no-store" },
      },
    );
    response.cookies.set(SESSION_COOKIE, "", {
      ...sessionCookieOptions(new Date(0)),
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
