import {
  confirmPhoto,
  galleryPhotos,
} from "@/modules/gallery/server/gallery.service";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";
import { readSameOriginJson } from "@/server/http/json-request";

export const runtime = "nodejs";

export function GET(request: Request) {
  return galleryResponse(
    async () =>
      galleryPhotos(
        await gallerySession(),
        Object.fromEntries(new URL(request.url).searchParams),
      ),
    true,
  );
}
export function POST(request: Request) {
  return galleryResponse(async () =>
    confirmPhoto(
      { session: await gallerySession() },
      await readSameOriginJson(request),
    ),
  );
}
