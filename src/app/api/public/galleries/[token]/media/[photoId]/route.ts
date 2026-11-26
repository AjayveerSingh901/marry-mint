import { guestPhotoMedia } from "@/modules/gallery/server/gallery.service";
import { galleryResponse } from "@/modules/gallery/server/http";

export function GET(
  request: Request,
  { params }: { params: Promise<{ token: string; photoId: string }> },
) {
  return galleryResponse(async () => {
    const { token, photoId } = await params;
    return guestPhotoMedia(
      token,
      photoId,
      new URL(request.url).searchParams.get("download") === "1",
    );
  });
}
