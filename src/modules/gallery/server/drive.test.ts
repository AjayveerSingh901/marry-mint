import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.stubEnv("GOOGLE_DRIVE_CLIENT_ID", "test-client");
  vi.stubEnv("GOOGLE_DRIVE_CLIENT_SECRET", "test-secret");
  vi.stubEnv("GOOGLE_DRIVE_ENCRYPTION_KEY", "a".repeat(64));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("requests limited Drive access and binds encrypted credentials to their wedding", async () => {
  const { driveConsentUrl, sealDriveValue, openDriveValue } =
    await import("./drive");
  const url = new URL(driveConsentUrl("state", "challenge"));
  expect(url.searchParams.get("scope")).toBe(
    "openid https://www.googleapis.com/auth/drive.file",
  );
  expect(url.searchParams.get("access_type")).toBe("offline");
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  const sealed = sealDriveValue("refresh-token", "drive-refresh:wedding-a");
  expect(sealed).not.toContain("refresh-token");
  expect(openDriveValue(sealed, "drive-refresh:wedding-a")).toBe(
    "refresh-token",
  );
  expect(() => openDriveValue(sealed, "drive-refresh:wedding-b")).toThrow();
});

it("puts the generated ID in the private staging folder and returns only the Google upload session", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ids: ["reserved-file"] }))
    .mockResolvedValueOnce(
      new Response(null, {
        headers: {
          Location:
            "https://www.googleapis.com/upload/drive/v3/files?upload_id=test",
        },
      }),
    );
  vi.stubGlobal("fetch", fetch);
  const { startDriveUpload } = await import("./drive");
  const result = await startDriveUpload("oauth-token", "staging-folder", {
    filename: "sample.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 500,
  });
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toMatchObject({
    id: "reserved-file",
    parents: ["staging-folder"],
  });
  expect(result).toEqual({
    id: "reserved-file",
    url: "https://www.googleapis.com/upload/drive/v3/files?upload_id=test",
  });
});
