import { beforeEach, expect, it, vi } from "vitest";
import { AppError } from "@/server/http/errors";
import {
  getEventsView,
  getEventView,
  getEventWorkspace,
} from "@/modules/events/server/event.service";
import EventsPage from "./page";
import AddEventPage from "./new/page";
import EditEventPage from "./[eventId]/edit/page";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => ({ value: "token" }) })),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
}));
vi.mock("@/modules/events/server/event.service", () => ({
  getEventsView: vi.fn(),
  getEventView: vi.fn(),
  getEventWorkspace: vi.fn(),
}));
beforeEach(() => vi.resetAllMocks());
it("redirects signed-out event list visits to sign in", async () => {
  vi.mocked(getEventsView).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Sign in.", 401),
  );
  await expect(EventsPage()).rejects.toThrow("redirect:/login");
});
it("redirects add-event visits without a wedding to wedding creation", async () => {
  vi.mocked(getEventWorkspace).mockRejectedValue(
    new AppError("NO_WEDDING", "Create a wedding.", 409),
  );
  await expect(AddEventPage()).rejects.toThrow("redirect:/app/wedding/new");
});
it("returns 404 for another tenant's event page", async () => {
  vi.mocked(getEventView).mockRejectedValue(
    new AppError("NOT_FOUND", "Event not found.", 404),
  );
  await expect(
    EditEventPage({ params: Promise.resolve({ eventId: "a".repeat(24) }) }),
  ).rejects.toThrow("not-found");
});
