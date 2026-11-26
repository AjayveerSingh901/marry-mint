import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { AppError } from "@/server/http/errors";
import { dataResponse, errorResponse } from "@/server/http/responses";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function gallerySession() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function galleryResponse(
  action: () => Promise<unknown>,
  list = false,
) {
  try {
    const result = await action();
    if (result instanceof Response) return result;
    return list
      ? Response.json(result, { headers })
      : dataResponse(result, { headers });
  } catch (error) {
    if (
      error instanceof AppError &&
      ["PHOTO_STORAGE_UNAVAILABLE", "DRIVE_UNAVAILABLE"].includes(error.code)
    )
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: 503, headers },
      );
    return errorResponse(error);
  }
}
