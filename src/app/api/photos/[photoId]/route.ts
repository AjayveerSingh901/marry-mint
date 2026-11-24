import { removeTeamPhoto } from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";
import { assertSameOrigin } from "@/server/http/json-request";

export const runtime = "nodejs";

export function DELETE(
  request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  return galleryResponse(async () => {
    assertSameOrigin(request);
    return removeTeamPhoto(await gallerySession(), (await params).photoId);
  });
}
