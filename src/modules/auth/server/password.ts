import "server-only";
import { verify } from "argon2";

// Public dummy hash keeps unknown-email verification on the Argon2 path.
const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=65536,t=3,p=1$BwcHBwcHBwcHBwcHBwcHBw$dj6NoC4wDPj1HQqUQY1lum0tlNsRoDMqtP/sL9bd5Us";

export async function verifyLoginPassword(
  passwordHash: string | undefined,
  password: string,
) {
  try {
    const matches = await verify(passwordHash ?? DUMMY_PASSWORD_HASH, password);
    return Boolean(passwordHash) && matches;
  } catch {
    await verify(DUMMY_PASSWORD_HASH, password);
    return false;
  }
}
