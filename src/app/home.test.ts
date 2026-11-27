import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cookies } from "next/headers";
import { getSessionUser } from "@/modules/auth/server/session";
import Home from "./page";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/modules/auth/server/session", () => ({
  SESSION_COOKIE: "mmm_session",
  getSessionUser: vi.fn(),
}));
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(cookies).mockResolvedValue({
    get: () => ({ value: "cookie-token" }),
  } as never);
});

describe("homepage session-aware navigation", () => {
  it("offers workspace actions and sign out after server-side session validation", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({
      id: "user-id",
      name: "Private Name",
      email: "private@example.com",
    });
    const html = renderToStaticMarkup(await Home());
    expect(getSessionUser).toHaveBeenCalledWith("cookie-token");
    expect(html).toContain('href="/app"');
    expect(html).toContain("My workspace");
    expect(html).toContain("Open workspace");
    expect(html).toContain("Sign out");
    expect(html).not.toContain('href="/login"');
    expect(html).not.toContain('href="/signup"');
    expect(html).not.toContain("private@example.com");
  });
  it("shows sign-in and signup actions for an invalid or expired session", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/signup"');
    expect(html).not.toContain("Sign out");
    expect(html).not.toContain('href="/app"');
  });
  it("supports credential-free anonymous rendering", async () => {
    vi.mocked(cookies).mockResolvedValue({ get: () => undefined } as never);
    vi.mocked(getSessionUser).mockResolvedValue(null);
    const html = renderToStaticMarkup(await Home());
    expect(getSessionUser).toHaveBeenCalledWith(undefined);
    expect(html).toContain("Sign in");
  });

  it("offers contact, Instagram, and WhatsApp sharing for the public homepage", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);
    const html = renderToStaticMarkup(await Home());

    expect(html).toContain('href="mailto:marrymint.site@gmail.com"');
    expect(html).toContain('href="https://www.instagram.com/marrymint.site/"');
    const whatsappHref = html.match(/href="(https:\/\/wa\.me\/\?text=[^"]+)"/);
    expect(whatsappHref).not.toBeNull();
    expect(new URL(whatsappHref?.[1] ?? "").searchParams.get("text")).toBe(
      "Check out Marry Mint, a shared space to plan your wedding with family. https://marrymint.site/",
    );
  });
});
