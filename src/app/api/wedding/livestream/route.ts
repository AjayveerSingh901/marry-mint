import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  getLivestreamWorkspace,
  updateLivestream,
} from "@/modules/livestream/server/livestream.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";

async function session() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const view = await getLivestreamWorkspace(await session());
    return dataResponse(view.settings, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    return dataResponse(await updateLivestream(await session(), input), {
      headers,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
