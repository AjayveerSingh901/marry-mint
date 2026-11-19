import "server-only";
import { notFound, redirect } from "next/navigation";
import { AppError } from "@/server/http/errors";

export function eventPageError(error: unknown): never {
  if (error instanceof AppError) {
    if (error.code === "UNAUTHORIZED") redirect("/login");
    if (error.code === "NO_WEDDING") redirect("/app/wedding/new");
    if (error.code === "NOT_FOUND" || error.code === "FORBIDDEN") notFound();
  }
  throw error;
}
