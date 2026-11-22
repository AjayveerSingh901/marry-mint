import { respondToInvitation } from "@/modules/guests/server/invitation.service";
import { AppError } from "@/server/http/errors";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const input = await readSameOriginJson(request, 4096);
    if (new URL(request.url).searchParams.size)
      throw new AppError(
        "VALIDATION_ERROR",
        "Remove unsupported query parameters.",
        400,
      );
    return dataResponse(
      await respondToInvitation((await params).token, input),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
