import "server-only";
import { env } from "../config/env";
import { AppError } from "./errors";

export function assertSameOrigin(request: Request) {
  const origin = new URL(env.appUrl);
  if (
    request.headers.get("origin") !== origin.origin ||
    request.headers.get("host") !== origin.host
  ) {
    throw new AppError("FORBIDDEN", "This request origin is unavailable.", 403);
  }
}

export async function readSameOriginJson(request: Request) {
  assertSameOrigin(request);
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Send an application/json request.",
      415,
    );
  }
  const maxBytes = 16 * 1024;
  if (Number(request.headers.get("content-length")) > maxBytes)
    throw new AppError("VALIDATION_ERROR", "The request is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader)
    throw new AppError("VALIDATION_ERROR", "Send a JSON request body.", 400);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new AppError(
          "VALIDATION_ERROR",
          "The request is too large.",
          413,
        );
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "VALIDATION_ERROR",
      "Send a valid JSON request body.",
      400,
    );
  } finally {
    reader.releaseLock();
  }
}
