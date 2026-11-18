import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WeddingForm } from "./wedding-form";

it("blocks native wedding submission until hydration installs the handler", () => {
  const html = renderToStaticMarkup(createElement(WeddingForm));
  const fieldset = html.match(
    /<fieldset\b[^>]*disabled=""[^>]*>([\s\S]*)<\/fieldset>/,
  )?.[1];
  expect(fieldset).toBeDefined();
  expect(fieldset).toContain('name="brideName"');
  expect(fieldset).toContain('name="location"');
  expect(fieldset).toMatch(/<button\b[^>]*type="submit"[^>]*disabled=""/);
});

it("prefills the edit form with saved details, including optional fields", () => {
  const html = renderToStaticMarkup(
    createElement(WeddingForm, {
      initialValues: {
        id: "a".repeat(24),
        brideName: "Priya",
        groomName: "Ajay",
        weddingDate: "2027-02-14",
        weddingTime: "18:30",
        timeZone: "Asia/Dubai",
        location: { formattedAddress: "Dubai" },
        title: "Our celebration",
        description: "An evening together",
      },
    }),
  );
  for (const value of [
    "Priya",
    "Ajay",
    "14",
    "2027",
    "18:30",
    "Dubai",
    "Our celebration",
  ])
    expect(html).toContain(`value="${value}"`);
  expect(html).toContain("An evening together</textarea>");
  expect(html).toContain('value="02" selected="">February');
  expect(html).not.toContain('name="timeZone"');
  expect(html).toContain("Save changes");
  expect(html).not.toContain("You’ll become this wedding’s first admin.");
});
