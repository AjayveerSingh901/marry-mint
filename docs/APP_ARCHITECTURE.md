# marry-mint application architecture

## Agreed starting point

Confirmed with the project owner on 15 November 2026:

- This is a fresh build; the checkout initially contained only four design docs.
- Use npm with a committed lockfile.
- Use Tailwind CSS.
- Include basic checks and CI from the scaffold; expand tests with each feature.
- Run the scaffold without external credentials. Connect Atlas with authentication.

The accepted system baseline is one TypeScript Next.js application, explicit REST
route handlers, MongoDB Atlas/Mongoose, Zod, custom database sessions and cookies,
R2 media, Resend email, Google Places discovery, and Vercel hosting/cron. There is
no separate backend service. The scaffold does not implement these later features.

## Current implementation

- A responsive public marketing homepage based on the approved minimalist Stitch
  desktop design, using Server Components for content and Tailwind-backed styles.
- Page-specific components and typed sample content in src/app/_components.
  The wedding dashboard, invitation, task, and RSVP previews use local sample data.
- Client Components for the mobile navigation and native Coming soon dialogs.
  Sign in and Start planning open the dialogs. FAQ uses native details/summary.
- Stitch wedding imagery in public/homepage and licensed, self-hosted Newsreader
  and DM Sans fonts in src/app/fonts. Runtime and builds require no Stitch credentials.
- Application origin validation with a local default and no required secrets.
- GET /api/health: Node.js liveness, returning { data: { status: "ok" } }, no-store.
- JSON success/error helpers. Unknown/internal errors expose generic messages.
- TypeScript strict mode, Biome, Prettier, and Vitest.
- Tests for configuration rejection and prevention of internal-error disclosure.
- GitHub Actions checks and production build with no provider credentials.

Authentication, database connectivity, domain models, CRUD, public wedding pages,
RSVP, email, uploads, and deployment have not been implemented. No claim in the
original design documents changes the source status described here.

## Public homepage milestone

Approved on 16 November 2026. The homepage includes navigation, hero, sample
wedding dashboard, wedding imagery, planning workflows, invitation/RSVP previews,
feature summaries, FAQ, and closing action/footer. Its content describes planned
V1 capabilities. Sample names, dates, tasks, and counts are illustrative.

Feature claims follow the existing V1 scope. WhatsApp sharing is manual, RSVP
reminders use email, and expenses track amounts paid and outstanding. The homepage
does not advertise realtime updates, automated WhatsApp messages, budget limits,
payment milestones, or event-specific member permissions. Unsupported popularity
and pricing claims from the design were omitted.

The wordmark uses Newsreader with a small CSS wedding-ring motif. Mobile layouts
adapt the approved desktop composition. Account actions provide Coming soon
feedback until authentication is implemented. Sample preview controls are rendered
as static illustrations. Backend integrations remain separate feature milestones.

The invitation and organiser previews share guest-specific invited events from
the same sample data. Escape dismisses an open dialog before the mobile menu,
preserving focus restoration. Dark sections use a light keyboard-focus outline;
dialogs retain the blue outline on their light surface.

## Code organization

src/app owns Next.js routing and HTTP adaptation. src/server owns infrastructure
used across domains. src/modules/<domain> will hold domain contracts, UI, and a
server subdirectory containing services, repositories, and models. Add each module
only when its feature is implemented. Tests are colocated with the relevant logic.

Proposed future example:

```text
src/app/api/events/route.ts
src/modules/events/contracts.ts
src/modules/events/components/
src/modules/events/server/event.model.ts
src/modules/events/server/event.repository.ts
src/modules/events/server/event.service.ts
src/server/db/connection.ts
```

Use concrete functions and repositories. Add abstractions only when their actual
callers need them. Module code does not import pages or route handlers. Provider
SDKs belong behind small shared adapters when their integrations are introduced.

## Request and rendering boundaries

REST requests follow authentication/authorization, Zod validation, service logic,
and persistence. Handlers parse HTTP and map results/errors; services own business
rules, cross-entity validation, and transaction coordination. Models define shape
and indexes; repositories contain queries scoped to the caller's wedding.

Browser mutations use the documented REST endpoints. Server Components may read
through the same authorized services directly, avoiding HTTP calls to the same
application. Both entry points enforce identical access rules. This is the initial
codebase convention, not a replacement for the REST API design.

Use Server Components by default. Interactive controls use Client Components and
receive explicit serializable DTOs. Keep models, secrets, provider SDKs, and server
services behind server-only imports. Vitest resolves server-only to a test shim
because its tests already run in Node; Next.js builds enforce the real boundary.

Future UI routes retain the documented URL surfaces:

| Surface           | Example location                     | URL             |
| ----------------- | ------------------------------------ | --------------- |
| Authentication    | app/(auth)/login/page.tsx            | /login          |
| Private workspace | app/(private)/app/page.tsx           | /app            |
| Wedding website   | app/(public)/w/[slug]/page.tsx       | /w/:slug        |
| Guest invitation  | app/(guest)/invite/[token]/page.tsx  | /invite/:token  |
| Guest gallery     | app/(guest)/gallery/[token]/page.tsx | /gallery/:token |

Route groups organize layouts and never constitute authorization. Add them with
working features. Mongoose and database access use the Node.js runtime.

## Authentication and tenant isolation: next milestone

Resolve the session, explicitly validate expiry, then resolve current membership.
Database TTL cleanup is not the session-expiry check. Membership removal must
affect the next protected request. Users without a wedding can reach onboarding.

Services receive a resolved access context; they do not trust client wedding IDs.
Wedding-owned queries require weddingId, and resource lookups require resource ID
plus weddingId. Validate linked entities in the same wedding. Cross-wedding
resources return NOT_FOUND. Member-management mutations require ADMIN, and
concurrent operations must never remove/demote the final Admin.

Select the password library, session lifetime, token-hashing details, reset-session
invalidation, origin/CSRF handling, rate counters, and database/index lifecycle
before implementing authentication. Current scaffold helpers provide no auth.

## Source documents and unresolved decisions

PRD.md defines product requirements; SYSTEM_DESIGN.md defines architecture;
DATABASE_DESIGN.md defines persistence; API_DESIGN.md defines HTTP contracts.
Respect explicitly scoped amendments and record conflicts instead of using an
unqualified document hierarchy or assuming newer dates always win.

The owner confirmed a fresh build. September notes describing completed code,
existing tests/rate counters, or approved Stitch artwork are historical design
context, not evidence of existing implementation. No matching artwork or code was
present in the initial scaffold. The public homepage now uses artwork fetched from
the owner's Stitch project. Carry useful requirements forward and reconcile them
before each feature.

| Issue                          | Required treatment                                                                                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guest tokens                   | API sections 44/108 explicitly introduce stable stored sharing secrets; session/reset/member tokens remain hashed. Ordinary CRUD must not disclose guest tokens.                                          |
| Gallery tokens                 | Database sections 19/20 still specify hash-only storage; API section 108 recommends a recoverable sharing secret. Resolve before creating the Wedding model.                                              |
| Token hashing                  | Database section 10 mentions SHA-256; later notes refer to existing HMAC rules. Choose the algorithm/key policy before auth; no existing implementation establishes it.                                   |
| Photos                         | The lifecycle addendum explicitly introduces PENDING/READY/DELETED and replaces metadata hard deletion with a hidden tombstone. Reconcile the earlier schema/index/API examples when implementing photos. |
| Task sorting                   | Task-specific notes say newest creation first; general sorting says dueDate ascending. Select and document the default with Tasks.                                                                        |
| Cron                           | The API specifies POST while Vercel Cron invokes GET. Reconcile invocation and secret verification before email jobs.                                                                                     |
| Import and analytics           | The PRD mentions imports and future metrics; import contracts are absent and technical docs exclude product analytics. Clarify release scope before adding either.                                        |
| Existing infrastructure claims | Rate counters, body-size guards, UI assets, and provider smoke tests described as existing are absent. Introduce the required pieces with their features.                                                 |

No speculative models, provider SDKs, databases, or fake success endpoints are
added to resolve these decisions during the scaffold.

## Configuration and tooling

Node.js 22 is the development/CI line, with 22.20.0 as the baseline. npm manages
dependencies, and package-lock.json records the resolved installation. .env.local
is ignored; .env.example contains only public placeholders and instructions.
NEXT_PUBLIC_APP_URL is a public HTTP(S) origin, defaulting to localhost:3000.
Provider configuration is introduced and validated with its first actual use.

The Turbopack root is explicitly this repository. Automatic Next.js agent-rule
rewrites are disabled so development startup preserves the maintained AGENTS.md;
that file still directs agents to the installed version's bundled Next.js guides.

Biome checks recommended code, React, and Next.js rules; Prettier handles formatting. The four
supplied source documents are excluded from automatic formatting. npm run check
runs formatting, linting, Next.js type generation/tsc, and Vitest. The production
build runs separately. GitHub Actions mirrors those commands after npm ci.

Vitest currently covers server logic in Node. Add component testing when there
are interactive components and Playwright when a complete user journey exists.
Database integration tests must use an isolated test database supporting the
transactions under test; provider tests must be separately opt-in. Default checks
must remain credential-free. Current tests do not verify Atlas or provider behavior.

## Incremental roadmap

1. Initial runnable scaffold and checks (this milestone).
2. Atlas, authentication, sessions, and then password reset with Resend.
3. Wedding creation, memberships, member invitations, and dashboard shell.
4. Events, then Tasks.
5. Guests, stable sharing, RSVP, then email delivery/bulk jobs and WhatsApp sharing.
6. Expenses, saved vendors, and Google Places discovery.
7. Published wedding website, themes, and YouTube livestream.
8. Organiser photos, then guest gallery/upload access and QR sharing.
9. Release verification, performance, and deployment.

Apply security, isolation, responsive behavior, errors, and meaningful tests during
each feature. Final release work does not replace those ongoing requirements.

## Scaffold acceptance

- A locked install, development server, welcome page, and liveness endpoint work.
- Formatting, lint, type checks, tests, and production build succeed independently.
- The production server serves the welcome page and health endpoint.
- No external credentials are required for this milestone.
- Invalid configured origins are rejected without disclosing their values.
- README/AGENTS commands match actual scripts and document PowerShell npm.cmd use.
- Existing source documents are preserved and no Git commit/push or deployment is
  part of this milestone.
