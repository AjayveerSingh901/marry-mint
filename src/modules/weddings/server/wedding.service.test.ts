import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionUser } from "@/modules/auth/server/session";
import {
  createWedding,
  deleteWedding,
  getWeddingWorkspace,
  updateWedding,
} from "./wedding.service";
import {
  deleteWeddingForUser,
  findWeddingForUser,
  persistWedding,
  updateWeddingForUser,
} from "./wedding.repository";

vi.mock("@/modules/auth/server/session", () => ({ getSessionUser: vi.fn() }));
vi.mock("./wedding.repository", () => ({
  deleteWeddingForUser: vi.fn(),
  findWeddingForUser: vi.fn(),
  persistWedding: vi.fn(),
  updateWeddingForUser: vi.fn(),
}));
const input = {
  brideName: "Ananya",
  groomName: "Rohan",
  weddingDate: "2027-02-14",
  timeZone: "Asia/Kolkata",
  location: { formattedAddress: "Udaipur" },
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getSessionUser).mockResolvedValue({
    id: "signed-in-user",
    name: "Ananya",
    email: "ananya@example.com",
  });
  vi.mocked(findWeddingForUser).mockResolvedValue(null);
});

describe("authorized wedding editing", () => {
  it.each([undefined, "", "invalid"])(
    "rejects missing or malformed edit precondition %s before writing",
    async (expectedWeddingId) => {
      await expect(
        updateWedding("valid", { expectedWeddingId, title: "Changed" }),
      ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
      expect(updateWeddingForUser).not.toHaveBeenCalled();
    },
  );
  it("resolves the user from the session and supports partial changes", async () => {
    await updateWedding("valid-token", {
      expectedWeddingId: "a".repeat(24),
      title: " Our celebration ",
    });
    expect(updateWeddingForUser).toHaveBeenCalledWith("signed-in-user", {
      expectedWeddingId: "a".repeat(24),
      title: "Our celebration",
    });
  });
  it("rejects an expired session before editing", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    await expect(
      updateWedding("expired", { title: "New title" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(updateWeddingForUser).not.toHaveBeenCalled();
  });
  it("rejects ownership or immutable sharing fields and invalid dates before editing", async () => {
    for (const changes of [
      {},
      { weddingId: "another-wedding" },
      { website: { slug: "changed" } },
      { role: "ADMIN" },
      { weddingDate: "2027-02-30" },
    ]) {
      await expect(
        updateWedding("valid", {
          expectedWeddingId: "a".repeat(24),
          ...changes,
        }),
      ).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
      });
    }
    expect(updateWeddingForUser).not.toHaveBeenCalled();
  });
});

describe("authorized wedding deletion", () => {
  const confirmation = {
    expectedWeddingId: "a".repeat(24),
    confirmation: "DELETE",
  };
  it("resolves the account from its session", async () => {
    await deleteWedding("token", confirmation);
    expect(deleteWeddingForUser).toHaveBeenCalledWith(
      "signed-in-user",
      confirmation.expectedWeddingId,
    );
  });
  it("rejects expired sessions before reaching storage", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    await expect(deleteWedding(undefined, confirmation)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    expect(deleteWeddingForUser).not.toHaveBeenCalled();
  });
  it("requires an explicit confirmation and rejects client ownership fields", async () => {
    for (const input of [
      {},
      { ...confirmation, confirmation: "" },
      { ...confirmation, userId: "other" },
      { ...confirmation, expectedWeddingId: "invalid" },
    ]) {
      await expect(deleteWedding("token", input)).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
      });
    }
    expect(deleteWeddingForUser).not.toHaveBeenCalled();
  });
});
describe("authorized wedding creation", () => {
  it("rejects missing or expired sessions before accessing wedding storage", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    await expect(createWedding(undefined, input)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    expect(await getWeddingWorkspace("expired")).toBeNull();
    expect(findWeddingForUser).not.toHaveBeenCalled();
    expect(persistWedding).not.toHaveBeenCalled();
  });
  it("takes ownership only from the current server session", async () => {
    await createWedding("valid-token", input);
    expect(persistWedding).toHaveBeenCalledWith("signed-in-user", input);
    await expect(
      createWedding("valid-token", { ...input, userId: "victim" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(persistWedding).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid inputs before accessing wedding storage", async () => {
    await expect(
      createWedding("valid", { ...input, weddingDate: "2027-02-30" }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: { weddingDate: expect.any(String) },
    });
    expect(findWeddingForUser).not.toHaveBeenCalled();
  });
  it("rejects existing memberships and lets database failures propagate safely", async () => {
    vi.mocked(findWeddingForUser).mockResolvedValue({
      id: "existing",
    } as never);
    await expect(createWedding("valid", input)).rejects.toMatchObject({
      code: "ALREADY_HAS_WEDDING",
    });
    expect(persistWedding).not.toHaveBeenCalled();
    vi.mocked(findWeddingForUser).mockRejectedValue(
      new Error("database unavailable"),
    );
    await expect(createWedding("valid", input)).rejects.toThrow();
    expect(persistWedding).not.toHaveBeenCalled();
  });
  it("resolves wedding reads through the current membership", async () => {
    await getWeddingWorkspace("valid");
    expect(findWeddingForUser).toHaveBeenCalledWith("signed-in-user");
  });
});
