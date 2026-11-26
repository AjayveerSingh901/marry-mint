import { disconnectDrive } from "@/modules/gallery/server/drive-connection";
import { galleryResponse, gallerySession } from "@/modules/gallery/server/http";
import { readSameOriginJson } from "@/server/http/json-request";

export function DELETE(request: Request) {
  return galleryResponse(async () =>
    disconnectDrive(await gallerySession(), await readSameOriginJson(request)),
  );
}
