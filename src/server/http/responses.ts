import "server-only";
import { AppError } from "./errors";

export function dataResponse<T>(data: T, init?: ResponseInit) {
  return Response.json({ data }, init);
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError && error.status >= 400 && error.status < 500) {
    return Response.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Internal/provider messages and stack traces are never returned to clients.
  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
