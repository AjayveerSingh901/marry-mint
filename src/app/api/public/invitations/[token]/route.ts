import { getPublicInvitation } from "@/modules/guests/server/invitation.service";
import { AppError } from "@/server/http/errors";
import { dataResponse, errorResponse } from "@/server/http/responses";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    if (new URL(request.url).searchParams.size)
      throw new AppError(
        "VALIDATION_ERROR",
        "Remove unsupported query parameters.",
        400,
      );
    return dataResponse(await getPublicInvitation((await params).token), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
