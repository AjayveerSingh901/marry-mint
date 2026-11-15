import { describe, expect, it } from "vitest";
import { AppError } from "./errors";
import { errorResponse } from "./responses";

describe("API error boundary", () => {
  it("preserves actionable validation errors for clients", async () => {
    const response = errorResponse(
      new AppError("VALIDATION_ERROR", "Invalid request data", 400, {
        email: "Invalid email address",
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request data",
        details: { email: "Invalid email address" },
      },
    });
  });

  it.each([
    new Error("Database URI contains private-password"),
    new AppError(
      "EXTERNAL_SERVICE_ERROR",
      "Provider credentials: private-password",
      503,
    ),
    "private-password",
    null,
  ])("hides internal failures from API responses", async (error) => {
    const response = errorResponse(error);
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body).toContain("INTERNAL_ERROR");
    expect(body).not.toContain("private-password");
    expect(body).not.toContain("stack");
  });
});
