import "server-only";
import type { SignupInput } from "../contracts";
import { User, Session } from "./models";
import { ensureAuthStorage } from "./storage";

export async function emailExists(emailNormalized: string) {
  return Boolean(await User.exists({ emailNormalized }));
}

export async function persistRegistration(
  input: SignupInput,
  passwordHash: string,
  sessionData: { tokenHash: string; expiresAt: Date },
) {
  const mongoose = await ensureAuthStorage();
  return mongoose.connection.transaction(async (session) => {
    const [user] = await User.create(
      [
        {
          name: input.name,
          email: input.email,
          emailNormalized: input.email.toLowerCase(),
          passwordHash,
        },
      ],
      { session },
    );
    await Session.create([{ userId: user._id, ...sessionData }], { session });
    return { id: String(user._id), name: user.name, email: user.email };
  });
}
