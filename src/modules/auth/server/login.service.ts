import "server-only";
import { AppError } from "@/server/http/errors";
import { signinSchema } from "../contracts";
import {
  findCredentials,
  createLoginSession,
} from "./authentication.repository";
import { verifyLoginPassword } from "./password";
import { limitLogin } from "./rate-limit";
import { newSession } from "./session";
import { ensureAuthStorage } from "./storage";

export async function loginAccount(input: unknown) {
  const result = signinSchema.safeParse(input);
  if (!result.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Please check the sign-in fields.",
      400,
    );
  const session = newSession();
  await ensureAuthStorage();
  const emailNormalized = result.data.email.toLowerCase();
  await limitLogin(emailNormalized);
  const user = await findCredentials(emailNormalized);
  const valid = await verifyLoginPassword(
    user?.passwordHash,
    result.data.password,
  );
  if (!user || !valid)
    throw new AppError(
      "INVALID_CREDENTIALS",
      "Invalid email or password.",
      401,
    );
  await createLoginSession(user._id, {
    tokenHash: session.tokenHash,
    expiresAt: session.expiresAt,
  });
  return {
    user: { id: String(user._id), name: user.name, email: user.email },
    hasWedding: false,
    token: session.token,
    expiresAt: session.expiresAt,
  };
}
