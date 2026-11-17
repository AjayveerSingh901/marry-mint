"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { SignoutButton } from "@/modules/auth/components/signout-button";
import { navigation } from "./homepage-content";

export function HomepageHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="page-container header-inner">
        <Brand />
        <nav aria-label="Main navigation" className="desktop-navigation">
          {navigation.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {signedIn ? (
            <div className="sign-in">
              <SignoutButton />
            </div>
          ) : (
            <Link href="/login" className="button button-text sign-in">
              Sign in
            </Link>
          )}
          <Link
            href={signedIn ? "/app" : "/signup"}
            className="button button-primary header-cta"
          >
            {signedIn ? "My workspace" : "Start planning"}
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
          </button>
        </div>
      </div>
      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        className="mobile-navigation"
        hidden={!menuOpen}
      >
        {navigation.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
        <Link
          href={signedIn ? "/app" : "/login"}
          className="button button-text"
          onClick={() => setMenuOpen(false)}
        >
          {signedIn ? "My workspace" : "Sign in"}
        </Link>
        {signedIn && <SignoutButton />}
      </nav>
    </header>
  );
}
