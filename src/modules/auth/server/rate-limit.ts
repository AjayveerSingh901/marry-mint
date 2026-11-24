import "server-only";
import { AppError } from "@/server/http/errors";
import { AuthRateLimit } from "./models";
import { hashAuthValue } from "./session";

async function consume(
  key: string,
  limit: number,
  windowMs: number,
  now: Date,
  message = "Too many authentication attempts. Please try again later.",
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
    throw new AppError("RATE_LIMITED", message, 429);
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

export async function limitPasswordResetRequest(
  emailNormalized: string,
  now = new Date(),
) {
  const message = "Too many reset requests. Please try again later.";
  await consume(
    `password-reset-email-${hashAuthValue("password-reset-email", emailNormalized)}`,
    3,
    15 * 60_000,
    now,
    message,
  );
  await consume("password-reset-request-global", 30, 60_000, now, message);
}

export async function limitPasswordResetAttempt(
  tokenHash: string,
  action: "check" | "reset",
  now = new Date(),
) {
  const message = "Too many reset attempts. Please try again later.";
  await consume(
    `password-reset-${action}-${tokenHash}`,
    10,
    15 * 60_000,
    now,
    message,
  );
  await consume(`password-reset-${action}-global`, 60, 60_000, now, message);
}

export async function limitInvalidPasswordResetAttempt(
  action: "check" | "reset",
  now = new Date(),
) {
  await consume(
    `password-reset-${action}-invalid-global`,
    60,
    60_000,
    now,
    "Too many reset attempts. Please try again later.",
  );
}

export async function limitGuestRsvp(token: string, now = new Date()) {
  const message = "Too many RSVP attempts. Please try again later.";
  await consume(
    `rsvp-invitation-${hashAuthValue("rsvp-invitation", token)}`,
    20,
    15 * 60_000,
    now,
    message,
  );
  await consume("rsvp-global", 300, 60_000, now, message);
}

export async function limitPhotoIssuance(
  weddingId: string,
  memberId?: string,
  now = new Date(),
) {
  const message = "Too many photo uploads. Try again in a few minutes.";
  const windowMs = 15 * 60_000;
  if (memberId) {
    await consume(`photo-member-${memberId}`, 120, windowMs, now, message);
    await consume(`photo-team-${weddingId}`, 600, windowMs, now, message);
  } else {
    await consume(`photo-guest-${weddingId}`, 60, windowMs, now, message);
  }
}
