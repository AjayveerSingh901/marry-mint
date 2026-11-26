import { moderatePhoto } from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";
import { readSameOriginJson } from "@/server/http/json-request";

export function PATCH(
  request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  return galleryResponse(async () =>
    moderatePhoto(
      await gallerySession(),
      (await params).photoId,
      await readSameOriginJson(request),
    ),
  );
}
