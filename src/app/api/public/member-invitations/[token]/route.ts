import { viewMemberInvite } from "@/modules/team/server/team.service";
import { dataResponse, errorResponse } from "@/server/http/responses";
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const view = await viewMemberInvite((await params).token);
    if (!view.invitation)
      return dataResponse(
        { state: view.state },
        { status: view.state === "UNAVAILABLE" ? 404 : 410, headers },
      );
    return dataResponse(
      { ...view.invitation, requiresLogin: true },
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
