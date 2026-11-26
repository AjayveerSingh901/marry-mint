import { type NextRequest, NextResponse } from "next/server";
import {
  driveCookie,
  finishDriveConnection,
} from "@/modules/gallery/server/drive-connection";
import { gallerySession } from "@/modules/gallery/server/http";
import { env } from "@/server/config/env";
import { AppError } from "@/server/http/errors";

export async function GET(request: NextRequest) {
  let result = "connected";
  try {
    await finishDriveConnection(
      await gallerySession(),
      request.cookies.get(driveCookie)?.value,
      request.nextUrl.searchParams,
    );
  } catch (error) {
    result =
      error instanceof AppError && error.code === "DRIVE_ACCOUNT_CHANGED"
        ? "account"
        : "error";
  }
  const response = NextResponse.redirect(
    new URL(`/app/gallery?drive=${result}`, env.appUrl),
  );
  response.cookies.set(driveCookie, "", {
    path: "/api/gallery/drive",
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
