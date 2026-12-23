import {
  reservePhoto,
  cancelPhoto,
} from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";
import { readSameOriginJson } from "@/server/http/json-request";

export const runtime = "nodejs";

export function POST(request: Request) {
  return galleryResponse(async () =>
    reservePhoto(
      { session: await gallerySession() },
      await readSameOriginJson(request),
    ),
  );
}

export function DELETE(request: Request) {
  return galleryResponse(async () =>
    cancelPhoto(
      { session: await gallerySession() },
      await readSameOriginJson(request),
    ),
  );
}
