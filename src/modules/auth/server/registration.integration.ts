import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { verify } from "argon2";
import mongoose from "mongoose";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/signup/route";
import { getAuthConfig } from "@/server/config/auth";
import { getDatabaseCheckConfig } from "@/server/config/database-check";
import { env } from "@/server/config/env";
import { Session, User } from "./models";
import { persistRegistration } from "./registration.repository";
import { registerAccount } from "./registration.service";
import { getSessionUser, hashAuthValue } from "./session";
import { ensureAuthStorage } from "./storage";

const run = randomUUID();
const emails = ["route", "concurrent", "rollback"].map(
  (kind) => `${kind}-${run}@example.com`,
);
const password = "a lovely test wedding day";
let connected = false;

beforeAll(async () => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const config = getDatabaseCheckConfig();
  if (config.dbName !== "marry_mint_test")
    throw new Error("Authentication write checks require marry_mint_test.");
  getAuthConfig();
  vi.stubEnv("MONGODB_URI", config.uri);
  vi.stubEnv("MONGODB_DB_NAME", config.dbName);
  await ensureAuthStorage();
  connected = true;
}, 30_000);

afterAll(async () => {
  try {
    if (connected) {
      // Remove only accounts created by this run. Retain schema indexes and TTL counters.
      const users = await User.find({ emailNormalized: { $in: emails } })
        .select("_id")
        .lean();
      await Session.deleteMany({
        userId: { $in: users.map((user) => user._id) },
      });
      await User.deleteMany({ emailNormalized: { $in: emails } });
    }
  } finally {
    await mongoose.disconnect();
    vi.unstubAllEnvs();
  }
}, 30_000);

it("creates an account through the REST handler, hashes the password, sets a cookie, and enforces session expiry", async () => {
  const input = {
    name: "Integration verification",
    email: emails[0],
    password,
  };
  const response = await POST(
    new Request(`${env.appUrl}/api/auth/signup`, {
      method: "POST",
      headers: {
        origin: env.appUrl,
        host: new URL(env.appUrl).host,
        "content-type": "application/json",
      },
      body: JSON.stringify(input),
    }),
  );
  expect(response.status).toBe(201);
  const payload = await response.json();
  expect(payload.data).toMatchObject({
    user: { name: input.name, email: input.email },
    hasWedding: false,
  });
  const token = response.headers
    .get("set-cookie")
    ?.match(/mmm_session=([^;]+)/)?.[1];
  expect(token).toMatch(/^[\w-]{43}$/);
  expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  const user = await User.findOne({ emailNormalized: input.email })
    .select("+passwordHash")
    .lean();
  expect(user).toBeTruthy();
  expect(await verify(user?.passwordHash ?? "", password)).toBe(true);
  expect((await User.findById(user?._id).lean())?.passwordHash).toBeUndefined();
  expect(await getSessionUser(token)).toEqual(payload.data.user);
  const tokenHash = hashAuthValue("session", token ?? "");
  const session = await Session.findOne({ userId: user?._id })
    .select("+tokenHash")
    .lean();
  expect(session?.tokenHash).toBe(tokenHash);
  expect(session?.tokenHash).not.toBe(token);
  await Session.updateOne(
    { tokenHash },
    { $set: { expiresAt: new Date(Date.now() - 1000) } },
  );
  expect(await getSessionUser(token)).toBeNull();
}, 30_000);

it("allows exactly one concurrent registration per normalized email", async () => {
  const input = {
    name: "Concurrency verification",
    email: emails[1],
    password,
  };
  const results = await Promise.allSettled([
    registerAccount(input),
    registerAccount({ ...input, email: input.email.toUpperCase() }),
  ]);
  expect(
    results.filter((result) => result.status === "fulfilled"),
  ).toHaveLength(1);
  const failure = results.find((result) => result.status === "rejected");
  expect(failure?.status === "rejected" && failure.reason).toMatchObject({
    code: "EMAIL_ALREADY_EXISTS",
    status: 409,
  });
  expect(await User.countDocuments({ emailNormalized: input.email })).toBe(1);
  const user = await User.findOne({ emailNormalized: input.email }).lean();
  expect(await Session.countDocuments({ userId: user?._id })).toBe(1);
}, 30_000);

it("rolls back the user if session persistence fails", async () => {
  await expect(
    persistRegistration(
      { name: "Rollback verification", email: emails[2], password },
      "test-hash",
      { tokenHash: "", expiresAt: new Date(Date.now() + 60_000) },
    ),
  ).rejects.toThrow();
  expect(await User.countDocuments({ emailNormalized: emails[2] })).toBe(0);
}, 30_000);
