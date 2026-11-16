# marry-mint project status

Last updated on 16 November 2026.

## Progress summary

| Milestone          | Status   | Completed        | Reference |
| ------------------ | -------- | ---------------- | --------- |
| Project scaffold   | Complete | 15 November 2026 | `3780c77` |
| Public homepage UI | Complete | 16 November 2026 | `07cfd22` |

The application runs locally with a responsive public homepage and illustrative
wedding-planning content. Sign in and Start planning open Coming soon dialogs.
Authentication, Atlas connectivity, and functional wedding-planning features are
pending. Agree on the next feature with the project owner before starting it.

The [application architecture](APP_ARCHITECTURE.md) records technical decisions,
implementation boundaries, unresolved design questions, and the proposed roadmap.

## Completed milestones

### 15 November 2026 — Project scaffold

**Status** — Complete. Commit `3780c77`.

Delivered a single Next.js App Router application with TypeScript strict mode,
Tailwind CSS, npm with a committed lockfile, and a Node.js 22 baseline. Added
configuration validation, server-only infrastructure, JSON response/error helpers,
and a liveness endpoint at `/api/health`.

Established Biome linting, Prettier formatting, Vitest, type checking, production
build commands, and basic GitHub Actions checks. Added development and architecture
guidance for incremental feature work.

**Verification** — Locked installation, local development server, production build,
production serving, and health endpoint were checked during scaffold delivery.
Formatting, lint, type checks, and 16 unit tests passed.

**Remaining work** — Add Atlas and Mongoose with authentication. Introduce other
provider integrations as their features are implemented. The scaffold runs without
provider credentials.

### 16 November 2026 — Public homepage UI

**Status** — Complete. Commit `07cfd22`.

Implemented the approved minimalist Stitch homepage with a header, hero, sample
wedding dashboard, wedding imagery, planning workflows, guest invitation and RSVP
previews, feature summaries, expandable FAQ, closing actions, and footer. Added
responsive layouts, mobile navigation, local Stitch photos, and licensed,
self-hosted Newsreader and DM Sans fonts.

Kept sample names, dates, tasks, guest counts, and RSVP summaries in typed local
content. Aligned feature claims with the documented V1 scope. Sign in and Start
planning provide Coming soon feedback.

Included the reviewed accessibility and sample-data fixes. Escape dismisses the
Sign in dialog while preserving the mobile menu and restoring focus to its trigger.
A subsequent Escape closes the menu. Dark sections use a light focus outline,
and light dialogs use blue. The invitation and organiser previews share the Sharma
family's invited events, Sangeet & Cocktail and Wedding Ceremony.

**Verification** — Formatting, lint, type checks, all 16 existing unit tests, and the
production build passed. Production HTTP checks passed for the homepage,
stylesheet, photos, image optimisation, and health endpoint. Browser checks covered
320, 390, 768, 1024, and 1440 pixel viewport widths, navigation, FAQ expansion,
dialog dismissal and focus restoration, focus styles, and consistent invited-event
content. UI behavior was checked interactively in the browser. The existing unit
suite covers server configuration and HTTP error handling.

**Remaining work** — Connect account actions when authentication is built. Replace
sample content with backend data where future features require it. Wedding
management, invitations, RSVP submission, expenses, vendors, wedding websites,
photo uploads, and provider integrations remain upcoming feature work.

## Maintaining this file

Add or update a dated milestone whenever a major feature is delivered or its status
materially changes. Record delivered scope, actual verification results, and
remaining work. Keep the progress summary current and preserve previous milestone
history. Base completion claims on the checkout and verification performed.
