import { NextResponse } from "next/server";
import {
  driveCookie,
  startDriveConnection,
} from "@/modules/gallery/server/drive-connection";
import { gallerySession } from "@/modules/gallery/server/http";
import { env } from "@/server/config/env";

export async function GET(request: Request) {
  try {
    const intent = await startDriveConnection(
      await gallerySession(),
      new URL(request.url).searchParams.get("weddingId"),
    );
    const response = NextResponse.redirect(intent.url);
    response.cookies.set(driveCookie, intent.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.appUrl.startsWith("https:"),
      path: "/api/gallery/drive",
      maxAge: intent.lifetime,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return NextResponse.redirect(
      new URL("/app/gallery?drive=error", env.appUrl),
    );
  }
}
