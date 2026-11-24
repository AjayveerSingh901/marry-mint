import { expect, it } from "vitest";
import {
  reminderDrafts,
  reminderMessage,
  whatsappNumber,
  whatsappReminderUrl,
} from "./reminder";

it.each([
  ["98765 43210", "919876543210"],
  ["+91 (98765) 43210", "919876543210"],
  ["919876543210", "919876543210"],
  ["0044 7700 900123", "447700900123"],
  ["+1 (202) 555-0123", "12025550123"],
  ["+44 (0)7700 900123", ""],
  ["+91 98765 43210 ext 2", ""],
  ["+01 202 5550123", ""],
  ["123", ""],
  ["", ""],
])(
  "normalizes %j without guessing an unfamiliar country code",
  (input, expected) => {
    expect(whatsappNumber(input)).toBe(expected);
  },
);

it("prefills both languages with the real names and includes the private link with edits", () => {
  const drafts = reminderDrafts("Sharma family", "Ananya", "Kabir");
  expect(drafts.en).toContain("Ananya and Kabir");
  expect(drafts.hi).toContain("Ananya और Kabir");
  const invitation = "https://example.test/invite/group-token";
  const message = reminderMessage(" कृपया जवाब दें! & धन्यवाद ", invitation);
  expect(message).toBe(`कृपया जवाब दें! & धन्यवाद\n\n${invitation}`);
  const href = new URL(whatsappReminderUrl("919876543210", message));
  expect(href.origin).toBe("https://wa.me");
  expect(href.pathname).toBe("/919876543210");
  expect(href.searchParams.get("text")).toBe(message);
});
