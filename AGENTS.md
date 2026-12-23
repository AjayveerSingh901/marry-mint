# marry-mint development guidance

## Start here (including when switching AI models)

Marry Mint is a wedding planning application for Indian couples and families.
The public website is https://marrymint.site. The existing repository contains
a substantial working implementation and a milestone history.

Use the [documentation map](docs/README.md#documentation-map) to find the relevant guides.

Before continuing work:

1. Read [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for the current feature
   inventory, verified behavior, open work, and recorded release history.
2. Read [docs/APP_ARCHITECTURE.md](docs/APP_ARCHITECTURE.md) for implemented
   architecture, owner-approved decisions, and remaining design conflicts.
3. Read [README.md](README.md) for setup and commands. Consult the relevant PRD,
   system, database, and API design sections for the particular task.
4. Check the current branch, Git status, recent commits, relevant source, and
   tests. Preserve existing user changes. Treat the supplied design documents
   as requirements and design context, and verify implementation against code.

## Required development workflow

Use [DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md) for every feature,
fix and documentation change. Continue on `dev`. Check the
[delivery tracker](docs/PROJECT_STATUS.md#delivery-tracker) before resuming.
Keep unrelated changes separate. Follow the requested stage and respect holds.

1. **Implement** the agreed scope, add meaningful tests and record checks.
2. **Review** the relevant diff, roles, tenant boundaries, failure paths and
   coverage. Record findings by severity with file references.
3. **Fix and recheck** findings. Record dispositions or “No fixes needed”.
4. **Manually test** the affected journeys and report actual results and gaps.
   For documentation, follow the guides and check references. Obtain explicit
   owner acceptance before delivery.
5. **Commit and push** only with owner authorization. Inspect the staged diff
   and verify the remote commit on `dev`. Deployment is a separate decision.

Workflow approval alone does not authorize a commit, push or deployment.
When work pauses, update the tracker with the next stage, evidence and holds.
Discussion-only requests remain read-only.

## Current product scope

- Public homepage, signup/login/logout, password recovery, wedding onboarding,
  and protected dashboard are implemented, including database-backed sessions.
- Wedding details, Events, Tasks, Guests, Invitations & RSVP, Wedding Team,
  Expenses, and My Vendors have persistent application flows.
- Guest invitations use private account-free links and manual WhatsApp sharing
  and reminders. Resend supports team invitations and password recovery.
- Gallery uses private Amazon S3 for direct uploads, guest upload/view/download settings, and Admin photo review.
- Live Wedding supports a team-managed YouTube link and a standalone guest
  watch page. Notifications and Settings are implemented.
- Terms, Privacy Policy, and homepage contact/social links are implemented.

The published wedding website and themes, vendor discovery, automated guest
email delivery and reminders, and gallery QR sharing remain future scope.
See the progress summary for outstanding provider, browser, and security
verification. Do not assume that owner acceptance, a passing test, or a ready
deployment proves every production flow works.

## Maintaining project progress

Update docs/PROJECT_STATUS.md whenever a major feature is built or its delivery
status materially changes. Add a dated milestone with its status, delivered scope,
verification performed, and remaining work or limitations. Update the progress
summary and retain earlier milestones so the file records the project's history.
Distinguish UI previews and sample data from working backend integrations. Report
only verification actually performed and identify anything still unverified.
Keep architecture decisions and implementation boundaries consistent with
docs/APP_ARCHITECTURE.md.

When handing off unfinished feature work, record what was changed, what remains,
the relevant files or commit, and the checks already performed. Keep decisions
needed across coding sessions in the repository documentation so a new AI model
can continue without depending on the previous chat history.

## Agreed choices

- One Next.js App Router application using TypeScript strict mode and Tailwind CSS.
- Use npm and commit package-lock.json. Do not add another package manager's lockfile.
- Public pages and default checks run without credentials. Authentication uses
  MongoDB Atlas and Mongoose. Add providers only for approved features.
- Run basic checks from the start and expand meaningful tests with each feature.
- Use Node.js 22 (the baseline is recorded in .nvmrc).
- Use Biome for code linting and Prettier for formatting.
- Account creation uses Argon2id, 15–128 Unicode-code-point passwords, fixed
  seven-day database sessions, and HMAC-SHA-256 token hashes with SESSION_SECRET.
  Spaces and passphrases are supported. Signup and login open /app, and logout
  invalidates the current database session before clearing its cookie.
- The owner requested application flows and manual review against the configured
  local application database visible in Compass (historically marry_mint_dev).
  The Vercel pilot uses separate configuration. Default tests remain credential-free.
  Run isolated live database checks only when requested. Confirm the target before
  any mutation; production records are never general test fixtures.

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

## Domain requirements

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
- Private Amazon S3 receives direct uploads. Enforce 1 GB per wedding and
  retain gallery photos until manual deletion. Do not add Redis, microservices, realtime,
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

Preserve the supplied design docs unless the task includes updating them. Record
architecture decisions in docs/APP_ARCHITECTURE.md and delivery evidence in
docs/PROJECT_STATUS.md. When asked
for discussion only, inspect and propose without modifying files or installing tools.
