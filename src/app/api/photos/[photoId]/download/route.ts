import { downloadTeamPhoto } from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";

export const runtime = "nodejs";

export function GET(
  _request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  return galleryResponse(async () =>
    downloadTeamPhoto(await gallerySession(), (await params).photoId),
  );
}
