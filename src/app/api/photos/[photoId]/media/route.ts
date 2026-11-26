import { teamPhotoMedia } from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";

export function GET(
  request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  return galleryResponse(async () =>
    teamPhotoMedia(
      await gallerySession(),
      (await params).photoId,
      new URL(request.url).searchParams.get("download") === "1",
    ),
  );
}
