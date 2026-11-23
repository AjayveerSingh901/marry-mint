import "server-only";

import { randomBytes } from "node:crypto";
import { env } from "@/server/config/env";
import { getResendConfig, sendPasswordReset } from "@/server/email/resend";
import { AppError } from "@/server/http/errors";
import {
  forgotPasswordSchema,
  passwordResetTokenSchema,
  resetPasswordSchema,
} from "../contracts";
import { hashPassword } from "./password";
import {
  assertResetTokenUsable,
  consumeResetToken,
  createResetToken,
  findResetAccount,
  invalidResetLink,
} from "./password-reset.repository";
import {
  limitInvalidPasswordResetAttempt,
  limitPasswordResetAttempt,
  limitPasswordResetRequest,
} from "./rate-limit";
import { hashAuthValue } from "./session";
import { ensureAuthStorage } from "./storage";

const RESET_TTL_MS = 30 * 60_000;

export async function preparePasswordResetRequest(input: unknown) {
  const result = forgotPasswordSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Please enter a valid email address.",
      400,
    );
  const email = result.data.email.toLowerCase();
  await ensureAuthStorage();
  await limitPasswordResetRequest(email);
  return email;
}

export async function deliverPasswordReset(emailNormalized: string) {
  try {
    const user = await findResetAccount(emailNormalized);
    if (!user) return;
    const config = getResendConfig();
    const token = randomBytes(32).toString("base64url");
    const reset = await createResetToken({
      userId: user._id,
      tokenHash: hashAuthValue("password-reset", token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
      passwordVersion: user.passwordVersion ?? 0,
    });
    // Keep the secret out of the page request URL and its access logs.
    const url = new URL("/reset-password", env.appUrl);
    url.hash = new URLSearchParams({ token }).toString();
    const result = await sendPasswordReset(config, {
      email: user.email,
      url: url.toString(),
      id: String(reset._id),
    });
    if (!result.ok) throw new Error("Reset email delivery was not confirmed.");
  } catch {
    // This runs after the public response. Do not log recipient, token, or provider details.
    console.error("Marry Mint password reset email could not be sent.");
  }
}

async function validateResetLink(input: unknown, action: "check" | "reset") {
  const token = passwordResetTokenSchema.safeParse(input);
  if (!token.success) throw invalidResetLink();
  const tokenHash = hashAuthValue("password-reset", token.data);
  await ensureAuthStorage();
  try {
    await assertResetTokenUsable(tokenHash);
  } catch (error) {
    if (
      error instanceof AppError &&
      (error.code === "INVALID_TOKEN" || error.code === "TOKEN_EXPIRED")
    )
      await limitInvalidPasswordResetAttempt(action);
    throw error;
  }
  await limitPasswordResetAttempt(tokenHash, action);
  return tokenHash;
}

export async function checkPasswordReset(input: unknown) {
  await validateResetLink(
    input && typeof input === "object" && "token" in input
      ? input.token
      : undefined,
    "check",
  );
}

export async function resetPassword(input: unknown) {
  const result = resetPasswordSchema.safeParse(input);
  if (!result.success) {
    if (result.error.issues.some((issue) => issue.path[0] === "token"))
      throw invalidResetLink();
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check your new password.",
      400,
      { password: result.error.issues[0].message },
    );
  }
  const tokenHash = await validateResetLink(result.data.token, "reset");
  const passwordHash = await hashPassword(result.data.password);
  await consumeResetToken(tokenHash, passwordHash);
}
