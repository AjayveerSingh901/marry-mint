import "server-only";
import { argon2id, hash } from "argon2";
import { AppError } from "@/server/http/errors";
import { signupSchema } from "../contracts";
import { emailExists, persistRegistration } from "./registration.repository";
import { limitSignup } from "./rate-limit";
import { newSession } from "./session";
import { ensureAuthStorage } from "./storage";

export async function registerAccount(input: unknown) {
  const result = signupSchema.safeParse(input);
  if (!result.success) {
    const details = Object.fromEntries(
      result.error.issues.map((issue) => [
        String(issue.path[0] ?? "form"),
        issue.message,
      ]),
    );
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check the signup fields.",
      400,
      details,
    );
  }
  const values = result.data;
  // Validate secret configuration before doing database or hashing work.
  const session = newSession();
  await ensureAuthStorage();
  await limitSignup(values.email.toLowerCase());
  if (await emailExists(values.email.toLowerCase())) {
    throw new AppError(
      "EMAIL_ALREADY_EXISTS",
      "An account with this email already exists.",
      409,
    );
  }
  const passwordHash = await hash(values.password, {
    type: argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
  try {
    const user = await persistRegistration(values, passwordHash, {
      tokenHash: session.tokenHash,
      expiresAt: session.expiresAt,
    });
    return {
      user,
      hasWedding: false,
      token: session.token,
      expiresAt: session.expiresAt,
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000 &&
      "keyPattern" in error &&
      error.keyPattern &&
      typeof error.keyPattern === "object" &&
      "emailNormalized" in error.keyPattern
    ) {
      throw new AppError(
        "EMAIL_ALREADY_EXISTS",
        "An account with this email already exists.",
        409,
      );
    }
    throw error;
  }
}
