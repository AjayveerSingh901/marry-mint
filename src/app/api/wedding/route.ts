import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  createWedding,
  updateWedding,
  deleteWedding,
} from "@/modules/weddings/server/wedding.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export async function DELETE(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const result = await deleteWedding(
      (await cookies()).get(SESSION_COOKIE)?.value,
      input,
    );
    return dataResponse(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const wedding = await createWedding(
      (await cookies()).get(SESSION_COOKIE)?.value,
      input,
    );
    return dataResponse(wedding, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const wedding = await updateWedding(
      (await cookies()).get(SESSION_COOKIE)?.value,
      input,
    );
    return dataResponse(wedding, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
