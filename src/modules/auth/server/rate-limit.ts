import "server-only";
import { AppError } from "@/server/http/errors";
import { AuthRateLimit } from "./models";
import { hashAuthValue } from "./session";

async function consume(
  key: string,
  limit: number,
  windowMs: number,
  now: Date,
) {
  const bucket = Math.floor(now.getTime() / windowMs);
  const id = `${key}:${bucket}`;
  const update = {
    $inc: { count: 1 },
    $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) },
  };
  let counter: { count: number } | null;
  try {
    counter = await AuthRateLimit.findOneAndUpdate({ _id: id }, update, {
      upsert: true,
      returnDocument: "after",
    }).lean();
  } catch (error) {
    if (!(
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ))
      throw error;
    // Two instances can race to create a fresh bucket. Increment the winning row.
    counter = await AuthRateLimit.findOneAndUpdate(
      { _id: id },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    ).lean();
  }
  if (!counter || counter.count > limit)
    throw new AppError(
      "RATE_LIMITED",
      "Too many authentication attempts. Please try again later.",
      429,
    );
}

export async function limitSignup(emailNormalized: string, now = new Date()) {
  await consume(
    `signup-email-${hashAuthValue("signup-email", emailNormalized)}`,
    5,
    15 * 60_000,
    now,
  );
  await consume("signup-global", 60, 60_000, now);
}

export async function limitLogin(emailNormalized: string, now = new Date()) {
  await consume(
    `login-email-${hashAuthValue("login-email", emailNormalized)}`,
    10,
    15 * 60_000,
    now,
  );
  await consume("login-global", 60, 60_000, now);
}
