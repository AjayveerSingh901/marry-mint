import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SignupForm } from "./signup-form";

describe("signup form before hydration", () => {
  it("disables credential fields and submission in the server-rendered form", () => {
    const html = renderToStaticMarkup(createElement(SignupForm));
    const fieldset = html.match(
      /<fieldset\b[^>]*disabled=""[^>]*>([\s\S]*?)<\/fieldset>/,
    )?.[1];
    expect(fieldset).toBeDefined();
    for (const name of ["name", "email", "password"]) {
      expect(fieldset).toContain(`name="${name}"`);
    }
    expect(fieldset).toMatch(/<button\b[^>]*type="submit"[^>]*disabled=""/);
  });
});
