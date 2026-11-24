import { confirmPhoto } from "@/modules/gallery/server/gallery.service";
import { galleryResponse } from "@/modules/gallery/server/http";
import { readSameOriginJson } from "@/server/http/json-request";

export const runtime = "nodejs";

export function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  return galleryResponse(async () =>
    confirmPhoto(
      { token: (await params).token },
      await readSameOriginJson(request),
    ),
  );
}
