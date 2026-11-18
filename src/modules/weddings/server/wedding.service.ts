import "server-only";
import { getSessionUser } from "@/modules/auth/server/session";
import { AppError } from "@/server/http/errors";
import {
  weddingSchema,
  weddingUpdateSchema,
  weddingDeleteSchema,
} from "../contracts";
import {
  findWeddingForUser,
  persistWedding,
  updateWeddingForUser,
  deleteWeddingForUser,
} from "./wedding.repository";

export async function getWeddingWorkspace(token: string | undefined) {
  const user = await getSessionUser(token);
  if (!user) return null;
  return { user, wedding: await findWeddingForUser(user.id) };
}

export async function deleteWedding(token: string | undefined, input: unknown) {
  const user = await getSessionUser(token);
  if (!user) throw new AppError("UNAUTHORIZED", "Please sign in.", 401);
  const result = weddingDeleteSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Confirm the wedding you want to delete.",
      400,
    );
  return deleteWeddingForUser(user.id, result.data.expectedWeddingId);
}

export async function createWedding(token: string | undefined, input: unknown) {
  const user = await getSessionUser(token);
  if (!user) throw new AppError("UNAUTHORIZED", "Please sign in.", 401);
  const result = weddingSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check your wedding details.",
      400,
      Object.fromEntries(
        result.error.issues.map((issue) => [
          String(issue.path[0] ?? "form"),
          issue.message,
        ]),
      ),
    );
  if (await findWeddingForUser(user.id))
    throw new AppError(
      "ALREADY_HAS_WEDDING",
      "You already belong to a wedding.",
      409,
    );
  return persistWedding(user.id, result.data);
}

export async function updateWedding(token: string | undefined, input: unknown) {
  const user = await getSessionUser(token);
  if (!user) throw new AppError("UNAUTHORIZED", "Please sign in.", 401);
  const result = weddingUpdateSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check your wedding details.",
      400,
      Object.fromEntries(
        result.error.issues.map((issue) => [
          String(issue.path[0] ?? "form"),
          issue.message,
        ]),
      ),
    );
  return updateWeddingForUser(user.id, result.data);
}
