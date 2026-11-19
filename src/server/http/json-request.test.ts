import { describe, expect, it } from "vitest";
import { readSameOriginJson } from "./json-request";
import { env } from "../config/env";

function request(body = "{}", extra: Record<string, string> = {}) {
  return new Request(`${env.appUrl}/api/auth/signup`, {
    method: "POST",
    headers: {
      host: new URL(env.appUrl).host,
      origin: env.appUrl,
      "content-type": "application/json",
      ...extra,
    },
    body,
  });
}

describe("signup request boundary", () => {
  it("accepts same-origin JSON", async () => {
    expect(await readSameOriginJson(request('{"name":"Priya"}'))).toEqual({
      name: "Priya",
    });
  });
  it("validates the browser Origin and Host when the server uses an internal request URL", async () => {
    const internal = new Request(
      "http://internal-server:4000/api/auth/signup",
      {
        method: "POST",
        headers: {
          origin: env.appUrl,
          host: new URL(env.appUrl).host,
          "content-type": "application/json",
        },
        body: "{}",
      },
    );
    expect(await readSameOriginJson(internal)).toEqual({});
  });
  it.each<Record<string, string>>([
    { origin: "https://other.invalid" },
    { host: "other.invalid" },
    { origin: "null" },
  ])("rejects untrusted origins or hosts", async (headers) => {
    await expect(
      readSameOriginJson(request("{}", headers)),
    ).rejects.toMatchObject({ status: 403 });
  });
  it("rejects non-JSON submissions", async () => {
    await expect(
      readSameOriginJson(
        request("password=secret", {
          "content-type": "application/x-www-form-urlencoded",
        }),
      ),
    ).rejects.toMatchObject({ status: 415 });
  });
  it("rejects malformed JSON without echoing the request", async () => {
    await expect(
      readSameOriginJson(request("private-password")),
    ).rejects.toMatchObject({
      status: 400,
      message: "Send a valid JSON request body.",
    });
  });
  it("bounds the actual body even when content-length understates its size", async () => {
    await expect(
      readSameOriginJson(request("x".repeat(16385), { "content-length": "1" })),
    ).rejects.toMatchObject({ status: 413 });
  });
  it("supports a bounded event payload with long Unicode descriptions while retaining the default limit", async () => {
    const body = JSON.stringify({
      description: "अ".repeat(5000),
      address: "अ".repeat(1000),
    });
    await expect(readSameOriginJson(request(body))).rejects.toMatchObject({
      status: 413,
    });
    expect(await readSameOriginJson(request(body), 32 * 1024)).toEqual(
      JSON.parse(body),
    );
    await expect(
      readSameOriginJson(request("x".repeat(32 * 1024 + 1)), 32 * 1024),
    ).rejects.toMatchObject({ status: 413 });
  });
});
