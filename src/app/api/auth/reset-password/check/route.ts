import { checkPasswordReset } from "@/modules/auth/server/password-reset.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await checkPasswordReset(await readSameOriginJson(request));
    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
