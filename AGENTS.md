# marry-mint development guidance

## Project status

This is a fresh build. The scaffold, public homepage UI, database connection
preparation, signup/sign-in UI, account creation with initial sessions, working
login/logout, and the protected wedding setup entry are complete.
Wedding creation, ADMIN memberships, compact saved details, Admin-only editing,
and confirmed archival by the creator Admin are implemented. Accounts without a wedding
open creation directly.
The protected wedding dashboard and full sidebar are implemented. Events now has
working list/create/edit/archive flows and feeds upcoming dashboard celebrations.
Tasks now supports list/create/edit, completion/reopening, confirmed deletion,
optional event links and date-only deadlines, and upcoming dashboard tasks.
Guest Management supports search, filters, creation, editing, event selection,
confirmed deletion, and dashboard group and capacity totals. Invitations & RSVP
supports private links, invited-event previews, and one response per guest group.
Event times use Indian Standard Time, with UTC persistence. Other future sidebar
sections open authorized Coming soon pages; their features remain upcoming.
Manual wedding-flow and dashboard/navigation review have passed, including owner
acceptance. Broader authorization, concurrency, and rollback review remain pending.
Wedding Team supports member viewing, Admin-only role changes, removal, sending
and revocation, and invitation acceptance with the matching account. The wedding
creator's membership is protected. The owner verified Resend delivery and an
authenticated Manager join on the private Vercel pilot. Password reset is
implemented with expiring, single-use links and revocation of existing sessions.
Live password-reset email testing and automated guest delivery remain upcoming.
Expenses records paid payments and advances, with same-wedding event links,
ledger filters, and a shared dashboard total. My Vendors supports creation,
editing, archival, event links, and optional agreed pricing. Expenses can link
to active vendors and retain existing links after archival.
Read docs/PROJECT_STATUS.md for completed milestones and current progress.
Implementation claims in the supplied design documents do not establish that
features exist in this checkout. Inspect source and tests before reporting status.

## Maintaining project progress

Update docs/PROJECT_STATUS.md whenever a major feature is built or its delivery
status materially changes. Add a dated milestone with its status, delivered scope,
verification performed, and remaining work or limitations. Update the progress
summary and retain earlier milestones so the file records the project's history.
Distinguish UI previews and sample data from working backend integrations. Report
only verification actually performed and identify anything still unverified.
Keep architecture decisions and implementation boundaries consistent with
docs/APP_ARCHITECTURE.md.

## Agreed choices

- One Next.js App Router application using TypeScript strict mode and Tailwind CSS.
- Use npm and commit package-lock.json. Do not add another package manager's lockfile.
- The scaffold runs without provider credentials. Add MongoDB Atlas and Mongoose
  with authentication; add other integrations when their features are implemented.
- Run basic checks from the start and expand meaningful tests with each feature.
- Use Node.js 22 (the baseline is recorded in .nvmrc).
- Use Biome for code linting and Prettier for formatting.
- Account creation uses Argon2id, 15–128 Unicode-code-point passwords, fixed
  seven-day database sessions, and HMAC-SHA-256 token hashes with SESSION_SECRET.
  Spaces and passphrases are supported. Signup and login open /app, and logout
  invalidates the current database session before clearing its cookie.
- The owner requested application flows and manual review against the configured
  application database visible in Compass, currently marry_mint_dev. Default tests
  remain credential-free. Run isolated live database checks only when requested.

## Sources and boundaries

Read docs/APP_ARCHITECTURE.md and the relevant parts of docs/PRD.md,
docs/SYSTEM_DESIGN.md, docs/DATABASE_DESIGN.md, and docs/API_DESIGN.md.
Report unresolved conflicts; an explicitly scoped amendment may supersede its
earlier description, but a date alone does not establish precedence.
For Next.js-specific changes, consult the version-matched guides bundled in
node_modules/next/dist/docs/.

- src/app owns pages, layouts, and thin REST route handlers.
- src/server owns shared server infrastructure. Mark server entry points with
  `import "server-only"` and never import them into Client Components.
- Add src/modules/<domain> when implementing that domain. Keep domain contracts,
  services, repositories, and models together. Do not generate unused module stubs.
- Add shared components only when there is actual reuse.
- Use Server Components by default and Client Components for interactive controls.
- Browser mutations use REST. Authorized server-rendered reads may call the same
  services directly. Both entry points must enforce the same authorization.
- Keep business logic out of pages and route handlers. Prefer functions and concrete
  repositories over generic frameworks or speculative abstractions.

## Domain requirements for upcoming work

- Wedding is the tenant boundary. Resolve access from the session and current
  membership, never a client-supplied weddingId. Scope queries and referenced
  entities to that wedding. Cross-wedding resources return NOT_FOUND.
- One wedding per user. ADMIN and MANAGER share normal features; member-management
  mutations require ADMIN. Preserve at least one Admin, including concurrent writes.
- Guests do not have accounts. Sessions use server-side persistence and secure
  cookies. Do not replace the documented authentication design without discussion.
- Use Zod for external inputs and Mongoose for persistence constraints.
- Use integer paise for money and the documented date/time conventions.
- Keep secrets out of browser bundles, logs, errors, and tracked files.
- R2 receives photo binaries directly. Do not add Redis, microservices, realtime,
  analytics SDKs, or provider adapters before they are needed and in scope.

## Commands and verification

Use npm.cmd instead of npm when PowerShell blocks npm.ps1 on this machine.

| Command            | Purpose                                                  |
| ------------------ | -------------------------------------------------------- |
| npm ci             | Install exact locked dependencies                        |
| npm run dev        | Start development server                                 |
| npm run check      | Formatting, lint, type checking, and unit tests          |
| npm run build      | Production build                                         |
| npm run start      | Serve an existing production build                       |
| npm run test:watch | Watch unit tests                                         |
| npm run db:check   | Opt-in live database connection and authentication check |
| npm run auth:check | Isolated registration, session, and transaction checks   |

Type checking generates Next.js types before tsc. Never rely on the build to run
lint. For changes, run relevant checks and the production build when affected.
Add tests for meaningful rules and failure cases, rather than implementation
snapshots or tests that only check static text. Keep database/provider integration
tests isolated from production and separate from credential-free default checks.

Preserve the supplied design docs unless the task includes updating them. Keep
new decisions and feature status accurate in docs/APP_ARCHITECTURE.md. When asked
for discussion only, inspect and propose without modifying files or installing tools.
