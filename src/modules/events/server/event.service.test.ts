import { getDashboardView } from "@/modules/weddings/server/dashboard.service";
vi.mock("@/modules/expenses/server/expense.repository", () => ({
  expenseSummaryForWedding: vi.fn(async () => ({
    totalExpensePaise: 0,
    currency: "INR",
    byCategory: [],
  })),
}));
vi.mock("@/modules/guests/server/guest.repository", () => ({
  guestSummaryForWedding: vi.fn(async () => ({
    groups: 0,
    capacity: 0,
    confirmed: 0,
  })),
}));
vi.mock("@/modules/tasks/server/task.repository", () => ({
  upcomingTasksForWedding: vi.fn(async () => []),
}));
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getWeddingWorkspace } from "@/modules/weddings/server/wedding.service";
import { AppError } from "@/server/http/errors";
import {
  archiveEvent,
  createEvent,
  getEvent,
  getEventsView,
  listEvents,
  updateEvent,
} from "./event.service";
import {
  archiveEventRecord,
  findEventForWedding,
  insertEvent,
  listEventsForWedding,
  replaceEvent,
  upcomingEventsForWedding,
} from "./event.repository";

vi.mock("@/modules/weddings/server/wedding.service", () => ({
  getWeddingWorkspace: vi.fn(),
}));
vi.mock("./event.repository", () => ({
  archiveEventRecord: vi.fn(),
  findEventForWedding: vi.fn(),
  insertEvent: vi.fn(),
  listEventsForWedding: vi.fn(),
  replaceEvent: vi.fn(),
  upcomingEventsForWedding: vi.fn(),
}));
const weddingId = "a".repeat(24);
const eventId = "c".repeat(24);
const actor = { userId: "current-user", weddingId };
const fields = {
  name: "Sangeet",
  startsAt: "2030-02-13T14:00:00Z",
  endsAt: "2030-02-13T18:00:00Z",
  venueName: "Garden",
  description: "",
};
const record = { ...fields, id: eventId, version: 2, archivedAt: null };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getWeddingWorkspace).mockResolvedValue({
    user: { id: actor.userId, name: "Priya", email: "priya@example.invalid" },
    wedding: { id: weddingId, role: "ADMIN" },
  } as never);
  vi.mocked(findEventForWedding).mockResolvedValue(record);
  vi.mocked(listEventsForWedding).mockResolvedValue([]);
  vi.mocked(upcomingEventsForWedding).mockResolvedValue([]);
});

describe("event authorization", () => {
  it("rejects expired sessions and accounts without weddings before event access", async () => {
    vi.mocked(getWeddingWorkspace).mockResolvedValueOnce(null);
    await expect(listEvents(undefined)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    vi.mocked(getWeddingWorkspace).mockResolvedValueOnce({
      user: {},
      wedding: null,
    } as never);
    await expect(createEvent("token", {})).rejects.toMatchObject({
      code: "NO_WEDDING",
    });
    expect(insertEvent).not.toHaveBeenCalled();
    expect(listEventsForWedding).not.toHaveBeenCalled();
  });
  it.each(["ADMIN", "MANAGER"])(
    "allows %s and resolves creation ownership from membership",
    async (role) => {
      vi.mocked(getWeddingWorkspace).mockResolvedValue({
        user: { id: actor.userId },
        wedding: { id: weddingId, role },
      } as never);
      await createEvent("token", { ...fields, expectedWeddingId: weddingId });
      expect(insertEvent).toHaveBeenCalledWith(actor, fields);
    },
  );
  it("rejects unsupported membership roles", async () => {
    vi.mocked(getWeddingWorkspace).mockResolvedValue({
      user: {},
      wedding: { role: "GUEST" },
    } as never);
    await expect(listEvents("token")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
  it("rejects stale creation forms and injected tenant IDs", async () => {
    await expect(
      createEvent("token", { ...fields, expectedWeddingId: "b".repeat(24) }),
    ).rejects.toMatchObject({ code: "WEDDING_CHANGED" });
    await expect(
      createEvent("token", {
        ...fields,
        expectedWeddingId: weddingId,
        weddingId: "other",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(insertEvent).not.toHaveBeenCalled();
  });
  it("scopes reads to current membership and returns NOT_FOUND for unavailable resources", async () => {
    await getEvent("token", eventId);
    expect(findEventForWedding).toHaveBeenCalledWith(weddingId, eventId);
    vi.mocked(findEventForWedding).mockRejectedValue(
      new AppError("NOT_FOUND", "Event not found.", 404),
    );
    await expect(getEvent("token", "d".repeat(24))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getEvent("token", "invalid-id")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
  it("uses the same authorized wedding for page data and dashboard events", async () => {
    const view = await getEventsView("token");
    expect(view.wedding.id).toBe(weddingId);
    expect(listEventsForWedding).toHaveBeenCalledWith(weddingId, {
      includeArchived: false,
    });
    const now = new Date("2030-01-01T00:00:00Z");
    const dashboard = await getDashboardView("token", now);
    expect(dashboard.wedding.id).toBe(weddingId);
    expect(upcomingEventsForWedding).toHaveBeenCalledWith(weddingId, now);
  });
});

describe("safe event updates and archiving", () => {
  it("validates the resulting start/end pair after merging partial changes", async () => {
    await expect(
      updateEvent("token", eventId, {
        expectedVersion: 2,
        startsAt: "2030-02-14T14:00:00Z",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: { endsAt: expect.any(String) },
    });
    expect(replaceEvent).not.toHaveBeenCalled();
  });
  it("clears optional values and passes the expected version to the atomic update", async () => {
    await updateEvent("token", eventId, {
      expectedVersion: 2,
      endsAt: null,
      venueName: "",
    });
    expect(replaceEvent).toHaveBeenCalledWith(
      actor,
      eventId,
      { ...fields, endsAt: null, venueName: "" },
      2,
    );
  });
  it("rejects stale versions and archived events before writing", async () => {
    await expect(
      updateEvent("token", eventId, { expectedVersion: 1, name: "Changed" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    vi.mocked(findEventForWedding).mockResolvedValue({
      ...record,
      archivedAt: "2030-01-01T00:00:00Z",
    });
    await expect(
      updateEvent("token", eventId, { expectedVersion: 2, name: "Changed" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(replaceEvent).not.toHaveBeenCalled();
  });
  it("requires archive confirmation and version before requesting soft archival", async () => {
    await expect(
      archiveEvent("token", eventId, { expectedVersion: 2 }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(archiveEventRecord).not.toHaveBeenCalled();
    await archiveEvent("token", eventId, {
      confirmation: "ARCHIVE",
      expectedVersion: 2,
    });
    expect(archiveEventRecord).toHaveBeenCalledWith(actor, eventId, 2);
  });
});
