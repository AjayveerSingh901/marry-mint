# Marry Mint application architecture

Use this guide to locate code, enforce access rules and reconcile design
decisions. See [system design](SYSTEM_DESIGN.md) for infrastructure,
[status](PROJECT_STATUS.md) for verification and the [workflow](DEVELOPMENT_WORKFLOW.md)
for delivery stages.

## Implementation map

| To change              | Start here                                                      | Check next                                                                                           |
| ---------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Pages and interactions | [App Router](../src/app)                                        | Domain components, contracts and accessibility                                                       |
| HTTP behavior          | [Route handlers](../src/app/api)                                | [API inventory](API_DESIGN.md#implemented-endpoints), input validation and authorization             |
| Business rules         | [Domain modules](../src/modules)                                | Services, repositories, models and colocated tests                                                   |
| Storage and providers  | [Server infrastructure](../src/server)                          | Server configuration, [collections](DATABASE_DESIGN.md#implemented-collections) and failure handling |
| Cross-domain policy    | [Decision register](#source-documents-and-unresolved-decisions) | [Product scope](PRD.md#feature-scope) and owner decisions                                            |

Read the boundaries first. Domain sections record implementation decisions
in context, including earlier increments. Use the current route and schema
inventories when an older example describes only part of a flow.

## Code organization

src/app owns Next.js routing and HTTP adaptation. src/server owns infrastructure
used across domains. Domain modules in `src/modules/` hold contracts, UI, and a
server subdirectory containing services, repositories, and models. Add each module
only when its feature is implemented. Tests are colocated with the relevant logic.

Implemented Events example:

```text
src/app/api/events/route.ts
src/modules/events/contracts.ts
src/modules/events/components/
src/modules/events/server/model.ts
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

Selected implemented routes relative to `src/`:

| Surface           | Example location                     | URL             |
| ----------------- | ------------------------------------ | --------------- |
| Authentication    | app/(auth)/login/page.tsx            | /login          |
| Private workspace | app/(private)/app/page.tsx           | /app            |
| Team invitation   | app/join/[token]/page.tsx            | /join/:token    |
| Guest invitation  | app/invite/[token]/page.tsx          | /invite/:token  |
| Guest livestream  | app/(guest)/live/[token]/page.tsx    | /live/:token    |
| Guest gallery     | app/(guest)/gallery/[token]/page.tsx | /gallery/:token |

The proposed public wedding website at `/w/:slug` has no page in this checkout.
Route groups organize layouts. Services enforce authorization. Mongoose and
database access use the Node.js runtime.

## Authentication and tenant isolation

Resolve the session, explicitly validate expiry, then resolve current membership.
Database TTL cleanup is not the session-expiry check. Membership removal must
affect the next protected request. Users without a wedding can reach onboarding.

Services receive a resolved access context; they do not trust client wedding IDs.
Wedding-owned queries require weddingId, and resource lookups require resource ID
plus weddingId. Validate linked entities in the same wedding. Cross-wedding
resources return NOT_FOUND. Member-management mutations require ADMIN, and
concurrent operations must never remove/demote the final Admin.

Registration uses the agreed Argon2id, fixed seven-day sessions, and HMAC-SHA-256
token hashing choices. Successful password reset revokes all existing sessions
for that account. Wedding membership authorization accompanies onboarding and
wedding-domain features.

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

| Issue                          | Required treatment                                                                                                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guest tokens                   | API sections 44/108 explicitly introduce stable stored sharing secrets; session/reset/member tokens remain hashed. Ordinary CRUD must not disclose guest tokens.                                                                      |
| Gallery tokens                 | Resolved for wedding creation by the explicit exception in API section 108. Store a stable high-entropy token with select:false and exclude it from ordinary DTOs. Earlier hash-only gallery storage is superseded within this scope. |
| Token hashing                  | Sessions and team invitations use purpose-separated HMAC-SHA-256 with SESSION_SECRET. The password recovery section records the implemented reset-token scheme.                                                                       |
| Photos                         | The gallery model stores PENDING/CANCELLED/READY/DELETING/DELETED for file lifecycle and a separate moderation field for guest visibility. Deletion retains a hidden metadata tombstone.                                              |
| Gallery storage                | The S3-only decision replaces R2 and Drive for all new gallery operations. Use a fresh collection and a 1 GB byte quota. Keep legacy data untouched.                                                                                  |
| Task sorting                   | Resolved by the owner on 19 November 2026: main list uses newest creation first, with ID tie-breaker. Dashboard deadlines use dueDate ascending.                                                                                      |
| Cron                           | The API specifies POST while Vercel Cron invokes GET. Reconcile invocation and secret verification before email jobs.                                                                                                                 |
| Import and analytics           | The PRD mentions imports and future metrics; import contracts are absent and technical docs exclude product analytics. Clarify release scope before adding either.                                                                    |
| Existing infrastructure claims | The supplied documents describe earlier infrastructure in a separate historical context. Inspect the current implementation and tests for rate limits, request guards, UI assets and provider checks.                                 |

Keep deferred work out of the runtime until its scope and contracts are agreed.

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

Vitest covers server logic and selected component rendering in Node.
Record browser checks separately from unit tests.
Database integration tests must use an isolated test database supporting the
transactions under test; provider tests must be separately opt-in. Default checks
must remain credential-free. Default tests use mocks; db:check and auth:check
separately verify Atlas behavior. Provider checks accompany their features.

## Atlas connection recovery

On 17 November 2026, recurring sign-in failures returned HTTP 500 after the
10-second MongoDB selection timeout. Direct read-only checks showed
ReplicaSetNoPrimary and TLS alert errors with default address selection. Repeated
IPv4 connections authenticated and passed ping. connectDatabase now sets family=4
while retaining TLS verification, the existing application database, and the
cached reconnecting client. This deployment choice requires IPv4 reachability.
After restart, a synthetic invalid sign-in returned INVALID_CREDENTIALS (401),
confirming database access through the normal authentication endpoint. Successful
sign-in with the owner's credentials remains for manual confirmation.

## Account creation milestone

Approved on 17 November 2026. Signup validates a strict name/email/password contract
on the browser and server. Name is limited to 120 characters and email to 254.
Passwords preserve every character and allow 15–128 Unicode code points, including
spaces and passphrases. Argon2id uses 64 MiB memory, three iterations, and one lane.
Signup stores the original trimmed email plus its lowercase normalized value.

POST /api/auth/signup validates the configured application Origin and Host, requires
JSON, and bounds the actual request body at 16 KiB. These checks happen before any
database access. Internal server URLs may differ behind a proxy; the trusted
browser Origin and Host are checked against NEXT_PUBLIC_APP_URL.

Server-only auth models use users, sessions, and auth_rate_limits. The first auth
operation creates the required collections and indexes deliberately, with cached
initialization across requests/reloads. Index creation failures fail closed and
can retry. A unique emailNormalized index enforces uniqueness under concurrent
registration. User creation and initial session creation share a MongoDB
transaction, including rollback on session failure. Atlas must support transactions.

SESSION_SECRET is a private 32-byte random value encoded as 64 hex characters,
validated lazily. Tokens use 32 random bytes as base64url. Database sessions store
only a domain-separated HMAC-SHA-256 token hash and a fixed seven-day expiry.
This agreed choice resolves the earlier SHA-256 versus HMAC ambiguity for sessions.
Cookie mmm_session is HttpOnly, SameSite=Lax, Path=/, and Secure in production.
Server reads enforce expiresAt greater than the current time independently of TTL
cleanup. Secret rotation invalidates existing cookies. User DTOs exclude hashes.

Shared MongoDB fixed-window counters cap valid signup attempts at 60/minute
globally and five per normalized email per 15 minutes. Email counter IDs use HMAC;
their rows expire through TTL. Duplicate-account attempts count toward the limits.
These initial thresholds are implementation choices for review. Index, counter,
connection, or transaction failures prevent account creation and produce safe errors.

The signup form prevents repeated in-flight submissions and shows real loading/error
states. It initially opened /account-created, superseded by /app in the login/logout
increment. The legacy confirmation route redirects to /app. Wedding creation is
implemented below; invitation acceptance remains a later increment. Wedding
services resolve current membership and tenant authorization for reads and writes.

npm run auth:check is an opt-in write test requiring dedicated MONGODB_TEST_URI,
MONGODB_TEST_DB_NAME=marry_mint_test, and SESSION_SECRET. It verifies registration,
password hashing, sessions, concurrent duplicate signup, and transaction rollback,
then deletes only its synthetic users/sessions. Required test indexes remain and
rate counters expire through TTL. npm run db:check remains read-only. Default
checks, public pages, and production builds remain credential-free.

## Login/logout and wedding setup entry

Approved on 17 November 2026. POST /api/auth/login validates strict email/password
input, normalizes email, and verifies the saved Argon2 hash. Existing passwords
are preserved exactly; signup minimum-length/composition rules are not reapplied.
Unknown emails use a public dummy Argon2 hash so verification still performs
password-hashing work. Missing accounts, wrong passwords, and malformed stored
hashes return the same generic credentials error. Successful login creates a fresh
seven-day session, sets the existing HttpOnly cookie, and returns a safe user DTO.
Current accounts have no implemented wedding membership, so hasWedding is false.
Membership resolution will accompany wedding onboarding.

Both signup and login check the email-specific counter before charging their
sitewide counter. Attempts rejected by the email limit consume no sitewide quota.
Login uses separate shared MongoDB counters capped at 60 attempts/minute globally
and ten per normalized email per 15 minutes. These are initial implementation
thresholds. Login and logout validate the configured Origin and Host. Login also
uses the bounded JSON request reader. Logout requires no request body, deletes
the presented session by its HMAC hash, then expires the cookie. An absent/expired
session returns 401 and clears a stale cookie; database deletion failure preserves
the cookie for retry and returns a safe error.

Both forms navigate to /app with a fresh document after authentication. The private
page validates the current session and expiry before rendering the signed-in user's
details. Unsigned visitors redirect to /login. Authenticated visitors to /signup
or /login redirect to /app. Sign out opens /login after server invalidation.
The owner selected the wedding setup entry with Create a wedding and Join a wedding
options. Both currently give Coming soon feedback. Wedding persistence,
memberships, and invitations are the next feature.

The owner requested normal app flows and manual verification using the application
database visible in Compass, currently marry_mint_dev. App requests consistently
use MONGODB_URI/MONGODB_DB_NAME. Default tests use mocks and local cryptography;
the optional isolated database check commands remain separate and require an
explicit request before use. No test-database operation is part of this increment.

## Password recovery

The sign-in recovery link opens `/forgot-password`, and the email opens
`/reset-password`. The forgotten-password API rate limits normalized email
requests before returning the same confirmation for known and unknown accounts.
The account lookup and Resend delivery run after the response. The existing
Resend provider configuration is shared with team invitations. Sending domains
should keep click tracking disabled for private links.

The reset token is random, expires after 30 minutes, and is stored as a
purpose-separated HMAC-SHA-256 hash. The email puts the raw token in the URL
fragment, and the client submits it in same-origin JSON for validation and
reset. Checking a link leaves it usable. A usable token is required before
charging the per-token and shared recovery quotas. Well-formed rejected tokens
use a dedicated quota for each action. A successful reset uses a transaction
to consume the token, replace the Argon2id password hash, advance the account's
password version, and delete the account's sessions. Other outstanding reset
links and sessions bound to the old version are then unusable, including a
session created by a login racing the reset. Earlier accounts and sessions
without a stored version use version zero.

## Wedding creation and initial membership

Implemented on 17 November 2026 from the owner's Create Your Wedding Stitch
screen, adapted to the existing signup colors, typography, and shared Brand.
The protected /app/wedding/new page uses a focused form with manual location
entry, required names/date/time zone, and optional title/description. The date
remains required under the PRD. Validation accepts any valid calendar date. Time zones
default to Asia/Kolkata and accept valid IANA identifiers. Field limits are 120
characters per name, 500 for location, 200 for title, and 2000 for description.

POST /api/wedding applies the existing same-origin and bounded JSON guards.
The service resolves the authenticated user and current membership. A transaction
creates the wedding and its first ADMIN membership together. The unique userId
membership index enforces one wedding per user under concurrent creation. Duplicate
membership writes return ALREADY_HAS_WEDDING. Public slugs use names and calendar
date, adding the wedding ObjectId on collision. Slugs remain stable after creation.

API section 108 explicitly introduces a gallery-token exception to earlier
hash-only storage. Wedding creation follows that scoped amendment with a random
32-byte base64url token stored server-side using select:false. Explicit ordinary
DTOs exclude it. Gallery sharing/uploads and website publication default to
disabled. Their working routes remain future features. The initial website theme
is CLASSIC.

The workspace service resolves the current session and membership on each read.
Wedding queries use the membership's weddingId and exclude deleted weddings.
Users with a wedding see their saved details at /app and return there from
the creation page. Login reports current membership through hasWedding.
Invitation acceptance, member-management mutations, photo uploads, and password
reset remain subsequent increments.

### Simple wedding screens, editing, and deletion

The owner requested a compact, image-free design on 17 November 2026. Wedding
screens now use warm ivory, blue, and muted gold with modest headings and a single
saved-details card. Signed-in users without a membership go directly from /app to
/app/wedding/new. Existing members see their saved wedding. Join/invitation UI is
deferred. Creation and editing show explicit day, month, and year inputs rather
than the browser's locale-dependent date input. Values remain ISO calendar dates;
the details card formats them in UTC without converting them to the wedding's time
zone. The original time-zone selector was superseded by the manual wedding-time
request below.

/app/wedding/edit prefills current values. PATCH /api/wedding accepts nonempty
partial changes to the existing wedding fields under the documented edit contract.
The 18 November 2026 stale-edit fix requires expectedWeddingId from the opened
edit page. The repository compares it to the current authorized membership before
writing and returns WEDDING_CHANGED (409) on a mismatch. The ID is a precondition
only. Queries still derive their tenant from membership, and the precondition is
excluded from persisted fields. This prevents an old tab from applying a deleted
wedding's details to its replacement. Edits without the precondition fail validation.
ADMIN and MANAGER may edit their current wedding. The service rejects ownership,
role, and sharing changes; the repository resolves the wedding from membership,
excludes deleted weddings, and preserves the public slug and location metadata.

The owner's requested Delete action adds a scoped DELETE /api/wedding contract.
It requires the existing session, same-origin bounded JSON, confirmation="DELETE",
and expectedWeddingId as a stale-screen precondition. The supplied ID never grants
access: the repository derives the tenant from current membership and requires
ADMIN. In one transaction it soft-deletes the wedding, disables sharing/publication,
and hard-deletes its memberships, following database design sections 92�93. The
last-admin rule applies to active weddings; access is removed as part of archiving
the whole tenant. This frees users to create another wedding. No restore or
physical-purge feature is introduced. A retry with no membership succeeds; a stale
request with a replacement wedding fails rather than deleting the new wedding.
The UI uses a confirmation dialog with initial focus on Keep wedding and prevents
duplicate in-flight deletion.

### Manual wedding time

On 17 November 2026 the owner requested entering a wedding time directly and
removing named time zones from the screens. Create and edit now offer an optional
Wedding time field. The REST contracts and wedding model add weddingTime as a
local HH:mm string. An empty string clears a saved time, and omission supports
existing records and partial updates. Validation rejects invalid hours/minutes,
seconds, and offsets. The details card displays the entered clock time in a
12-hour format, or To be decided when blank. It uses no time-zone conversion.

This is a scoped addition to the supplied wedding contracts. The existing
required timeZone metadata is retained for compatibility with the documented
future event timestamp rules. Creation uses the existing Asia/Kolkata default,
and editing preserves the saved value. Time zones are absent from the current
forms and details card. The manually entered weddingTime is a local display value
and is not an instant for scheduling reminders. Event scheduling conventions must
be reconciled when Events is implemented.

Live wedding-flow verification remains pending after Atlas TLS/primary-discovery
errors. Automated tests use mocks, so they do not prove live transaction rollback.
Interactive responsive and dialog review also remains pending. The webpack
production build is used for verification because the default Turbopack CSS worker
has failed to start in this environment.

## Wedding dashboard and workspace navigation

Implemented from the owner's Stitch desktop dashboard
projects/13100345171131312670/screens/f0bbe25f521b45bc89a93cff99f6b4ac
and mobile reference e6833aec9b25488a8fb7b76066045d3f on 18 November 2026.
The protected /app entry shows saved couple, date, optional clock time, location,
wedding details, and countdown. Signup/login and successful wedding creation
already return here. Accounts without a wedding continue to open creation.

The 26 November Stitch redesign places the saved date, time, venue, and
countdown in a welcome panel. The first upcoming event is featured and other
events remain linked in chronological order. On phones, the celebrations
appear before the compact wedding details. The planning cards use existing
task, guest, and paid expense data. The shared desktop sidebar starts with
the existing brand and navigation.

The shared WorkspaceShell and navigation live alongside their actual wedding
domain in src/modules/weddings/components. Desktop navigation lists Dashboard,
Events, Tasks, Guests, Invitations & RSVP, Wedding Team, Vendors, Expenses,
Gallery, Live Wedding, and Settings. The shared desktop and mobile top bar
places Notifications beside Home. The Wedding Website placeholder stays in
the route allowlist. Mobile uses the sidebar destinations in a
native modal drawer with Escape, focus restoration, and close-on-navigation.
Moving to the desktop breakpoint closes an open drawer. Current destinations
have aria-current. The allowlisted /app/[section] route provides protected Coming
soon pages for planned features. Unknown sections return NOT_FOUND.
Every page resolves its session and current wedding membership through the
existing service. No new feature models, mutations, or aggregate API are introduced.

The protected Settings page at `/app/settings` uses the current wedding
workspace to show saved names, date, and location. Admins can open the
existing wedding edit form. Both roles can open Wedding Team and Gallery,
where the existing server authorization rules apply. Settings adds no
persistence or API endpoints.

Notifications at `/app/notifications` shows items that currently need attention.
Admins and Managers see overdue incomplete tasks from their wedding, ordered by
due date. A task becomes overdue after its due date passes in the wedding's
saved time zone. Only Admins receive the count of finished guest uploads awaiting
moderation. The page reads existing task and gallery records through a
server-rendered service and links to the existing edit and review screens.
This increment implements a current-work view within the PRD's boundary on
persistent notification inboxes and push notifications.

The countdown compares calendar dates in the saved wedding time zone using UTC
day arithmetic, including leap days and daylight-saving changes. It is calculated
on each page render, with separate wording for today and past dates. The optional
wedding time displays exactly as entered. The owner narrowed the Wedding settings
permissions on 20 November 2026. Only Admins can edit details. Archival requires
both Admin membership and the wedding's stored creator ID. The server enforces
both rules and retains stale-wedding preconditions. The dashboard receives an
isCreator flag rather than the creator ID. The older API design permits Manager
edits, but the owner's decision supersedes it for wedding details. Other planning
features retain their existing permissions.

The owner's existing logo, manual-time preference, image-free wedding screens,
and saved data supersede the exports' sample venues, timezone labels, Atelier
branding, verification claims, sample ceremonies, and synchronization claims.
The Upcoming celebrations area is an explicit empty state until Events is built.
The implementation uses self-hosted fonts and inline interface icons rather than
the export's remote icon font or Tailwind CDN script.

## Wedding Events

Implemented on 19 November 2026 from the owner's Stitch Events screens
82337cd56f38431bad6cc8efea361c3a (list), 4156e22090ab4ac6acb4f7221ea2ed34
(add), 9f472b48576a46ca9f357b6611161190 (edit/archive), and
f9fba31737414a7a8bc403dbebdf3cea (mobile), in project 13100345171131312670.
The existing workspace shell, logo, sidebar, fonts, and session controls are reused.
The Events palette and typography match sign-in: white cards with warm borders,
cream inputs, muted gold preset chips, blue actions, italic Newsreader headings,
and DM Sans body text. This styling adjustment preserves layout and behavior.
Overview cards use the sign-in editorial panel's cream/gold gradient; forms retain
the sign-in form card's white surface and cream inputs.
The application shows saved events rather than the design's sample ceremonies,
simulation controls, search controls, verification badges, or Atelier branding.

The owner explicitly confirmed that all events take place in India. Forms use
day/month/year and clock-time inputs, convert IST (+05:30) to UTC for persistence,
and render events in Asia/Kolkata. This scopes the documented Wedding.timeZone
rendering convention for this India-only increment. Existing wedding metadata is
retained. A blank end date uses the start date when an end time is entered; an
explicit next-day end supports overnight events. Both end fields blank clear the
end timestamp. The end must strictly follow the start.

src/modules/events owns contracts, local-time conversion, components, services,
repositories, model, and storage initialization. Protected pages at /app/events,
/app/events/new, and /app/events/[eventId]/edit use the same services as REST reads
and writes. Unknown/cross-wedding IDs return NOT_FOUND. ADMIN and MANAGER have
normal event access. Archived events are read-only and excluded from default lists
and dashboard queries. Upcoming dashboard reads select the next three active
events with startsAt at or after the request time. A single authorized workspace
supplies both the dashboard heading and event query.

REST exposes GET/POST /api/events and GET/PATCH/DELETE /api/events/:eventId.
List filters support includeArchived, from, and to, with stable startsAt/_id order.
DTOs include version and archivedAt. POST additionally requires expectedWeddingId
as a stale-form precondition, never as a grant of tenant access. PATCH requires
expectedVersion plus changed fields, validates the merged start/end pair, and
atomically matches/increments __v. DELETE requires confirmation=ARCHIVE and
expectedVersion, sets archivedAt, and returns success on a repeated archive.
These preconditions are scoped additions to the supplied API contracts.

Mutations recheck current membership inside a transaction and write the active
parent wedding's __v before writing the event. This serializes against wedding
archival and competing event mutations. Event updates/archive also compare their
own version. A conflict returns CONFLICT (409) and asks the user to reload. Indexes
support wedding/start ordering and wedding/archival queries. Original event records
and references are retained on archive. No restore workflow is introduced.

Text limits are 200 for event/venue names, 1000 for addresses, 5000 for descriptions,
and 500 for dress codes. Event create/update JSON has a bounded 32 KiB allowance
to support Unicode content at these limits. The shared JSON reader retains its
16 KiB default for other callers. All mutations use the existing same-origin guard.
Cover uploads remain deferred under the explicit API amendment. Other planning
features remain future increments.

## Wedding Tasks

Implemented on 19 November 2026 from Stitch project 13100345171131312670:
4e3ded3376884596ac488e8c9cb531a6 (list), fde186078a8a4bce8ce24fac25268cb5
(add/edit), ec460292d79b4df3ac01e6416a51cece (dashboard), and
17a4e83ead414bef826b176a24c9f0de (mobile). Use the existing workspace navigation,
logo, and session controls. Tasks has a warm cream background, white task rows,
gold event chips, blue controls, and modest italic Newsreader headings. Simulation
controls, stock photos, Atelier branding, sample tasks, progress percentages, and
autosave/realtime claims from the export are omitted.

The owner explicitly scoped this increment to TODO and COMPLETED, a required
title (trimmed, maximum 200), optional notes (description, maximum 2000), optional
event, optional date-only deadline, and confirmed hard deletion. This narrows the
source documents' broader task requirements for this increment. Assignments,
priorities, IN_PROGRESS, My Tasks, reminders, and recurring tasks remain deferred;
their fields and filters are rejected rather than simulated. The owner resolved
the sorting conflict in favor of newest created first, with descending ID as a
stable tie-breaker. Status filters combine with page/limit, preserving the filter
in pagination links; default page size is 20, maximum 100, maximum page 100000.

src/modules/tasks owns contracts, date helpers, components, services, repository,
model, and lazy collection/index setup. src/app owns protected list/new/edit pages
and thin REST handlers. Browser mutations use REST. Both Server Component reads
and handlers authorize through getPlanningWorkspace in the wedding module, shared
with Events. Dashboard orchestration moved to the wedding module and resolves one
authorized workspace for both event and task panels.

REST exposes GET/POST /api/tasks and GET/PATCH/DELETE /api/tasks/:taskId. List
responses include data, pagination, and status counts without workspace/session
context. Single-record DTOs contain a scoped nullable event summary and no tenant
metadata. Creation requires expectedWeddingId only as a stale-form precondition;
membership determines ownership. Edits require expectedVersion and at least one
supported change. Deletion requires expectedVersion and confirmation=DELETE.
These scoped API additions match the Events precondition approach. Mutation bodies
use the existing same-origin guard and 16 KiB bound.

Transactions recheck membership and write the active wedding's version before
task writes, sharing serialization with event/wedding archival. New event links
must belong to the wedding and be active, verified inside the transaction.
Existing archived/unavailable links can be retained or cleared; the form labels
them explicitly. Task updates/deletes compare and increment/check the task version
to reject stale forms and concurrent writes. Completion timestamps are server-owned:
set on transition into COMPLETED, retained during metadata edits or repeated
completion, and cleared on reopening. Tasks are leaf records and are hard deleted.

Date-only inputs convert midnight in Wedding.timeZone to UTC, following the task
API convention (including DST where applicable); no timezone control is shown.
Unchanged deadlines retain their exact API instant. Overdue means an incomplete
task whose wedding-local deadline date is before today, not midnight earlier today.
The dashboard selects the three earliest dated TODO tasks, including overdue work;
undated tasks remain visible in the Tasks list. Default tests remain credential-free.
Live persistence, rollback, concurrency, and responsive/keyboard review require
separate verification; implementation does not imply those checks passed.

## Guest Management

The organizer workspace implements searchable, paginated guest groups and
separate add/edit screens. Stitch references in project 13100345171131312670
are 4c74f7fad2f84d07ad4fc6ecf70ad163 (list), 80554d03b71c42b495c2ec000872ce3e
(form), ead3b163c1634102be63bf1b21a67c0c (mobile), and
d7f5fc2295e74f0fb5844b25d6635089 (dashboard). The cream palette, gold event
chips, and compact totals use the existing workspace navigation and fonts.

One record represents an invitation group. Party limits include the named
guest and default to one. Contact details, notes, and event selection are
optional. New links require active events in the same wedding. Existing
archived or unavailable links can be retained or cleared. The dashboard displays
the number of groups and the sum of all party limits for the authorized wedding.
RSVP status is read-only and new groups start pending.

The Guests service resolves tenancy from the session and membership. Guest
REST reads support name/email/phone search, event and RSVP filters, delivery
state filtering, and name/ID pagination. Writes use the specified 8 KiB JSON
limit and same-origin guard. Creation uses an expectedWeddingId precondition.
Edits and confirmed permanent deletion use expectedVersion. Writes serialize
with event and wedding archival using the shared parent write pattern.
Edits preserve RSVP data and guard against capacity falling below recorded
attendance.

The stable-sharing exception in API §§44/108 applies. Guest creation generates a
unique 32-byte random invitation secret with default selection disabled.
Ordinary responses explicitly project public organizer fields and leave out
secrets and normalized email. Guest deletion must cancel pending email jobs
when the delivery feature introduces them.

## Guest invitations and RSVP

The Invitations & RSVP workspace adapts the planner and recipient Stitch desktop
and mobile designs. Admins and Managers can search and filter guest groups and
preview or copy their stable invitation link. The sharing API retrieves the
secret only after wedding membership is resolved and builds the URL from the
configured origin. Links require at least one active event. Previewing and
copying do not mark an invitation as delivered.

Guests can open /invite/:token without an account. The page and API project only
public wedding details and active events invited to that group within its
wedding. They use private no-store responses, no-referrer and noindex, and
exclude token paths from Next request logging. Events display in IST. Deleted
guests, archived weddings, and links without active events become unavailable.
When the tab regains focus or an RSVP conflicts with an edit, the page refreshes
the complete invitation and keeps any unsaved RSVP choices. Submission pauses
while the invitation refresh is in flight.

Each guest group submits one editable RSVP for its entire invitation. Declines
save zero. Attendance must be within the current group limit. Validate the link
and input before rate limiting, then consume the invitation quota before the
shared quota. RSVP writes use the same-origin guard, a wedding transaction, and
an atomic guest revision/capacity check. Identical replies preserve the saved
timestamp. Organiser cards summarize group statuses and confirmed attendees
independently of planned capacity. The wedding dashboard also shows the confirmed
headcount. Email delivery, scheduled reminders, deadlines and per-event RSVPs
remain deferred.

Manual RSVP reminders reuse the authenticated invitation-link endpoint with
`purpose=reminder`. The lookup requires a pending guest group and an active
invited event in the signed-in member's wedding. It returns the stable private
link, editable English and Hindi message templates, and a WhatsApp-ready phone
number when the saved number can be normalized. Indian mobile numbers can omit
the country code. Other numbers should include an explicit international prefix.
The planner copies the message or opens the draft in WhatsApp for manual sending.
These actions leave the invitation's delivery and RSVP state as-is.

## Wedding Team invitations

The Wedding Team sidebar replaces the Settings location described in the PRD for
this feature. Members can view the roster per the API contract. Admins also get
pending invitations, paginated at 20 per page, and can send or revoke. The design uses Stitch
screens 44a4c3f6a23e418dbb3bd600dd5459e4 (team),
16c5057dff3b4053b11788a732a25c8b (send),
149ef4dbbb264c358a8b0bf40e36cee4 (recipient), and
08b253d7f2ee46e9b42d2595c469a6bf (recipient states).

An invitation expires after seven days. The database stores a domain-separated
HMAC-SHA-256 hash of a 32-byte random token. A partial unique index prevents
duplicate pending invitations for a normalized email in the wedding. When an
Admin replaces an expired invitation, the older record is marked EXPIRED to
release its index slot. Same-origin REST writes recheck the Admin role and
active wedding. The invite form includes an expected wedding ID to detect a
stale workspace.

Resend receives the recipient address and private link through a server-only
plain-text adapter with a per-invitation idempotency key. Sending requires a
verified RESEND_FROM_EMAIL and RESEND_API_KEY. NEXT_PUBLIC_APP_URL supplies the
link origin and must be reachable by recipients. The code reserves the
invitation before sending and revokes the pending link if the provider response
cannot confirm the send. The Admin can then retry with a fresh invitation.
When an app crash leaves an unconfirmed pending record, the Admin can revoke it
before sending a replacement.

The recipient page at /join/:token displays a scoped invitation summary.
Sign-in and signup retain the token in the browser URL fragment and return to
the invitation. Accepting checks expiration, normalized account email,
revocation status, and the one-wedding rule before atomically claiming the
invite and inserting a membership. A matching existing member keeps their
current role. The shared parent wedding write coordinates acceptance, revoke,
and wedding archival. Token routes use private no-store responses, no-referrer
and noindex, and are excluded from Next.js incoming request logging.

Admins can change the role of a current member or remove their membership through
PATCH and DELETE /api/members/:membershipId. The server scopes both operations
to the caller's wedding, rechecks Admin membership, and writes the parent
wedding inside the transaction to serialize competing team and planning writes.
Wedding detail edits now participate in that transaction pattern. The creator
membership is protected from demotion and removal because only the creator Admin
can archive the wedding. A separate last-Admin check guards older records and
concurrent writes. Removing a member deletes their membership and keeps their
account and session. Workspace access is rechecked on the next request.

## Wedding expenses

The owner selected paid-only tracking on 24 November 2026. The ledger records
payments and advances already made and shows the same wedding-wide total on
`/app/expenses` and the dashboard. The homepage's illustrative amounts do not
define ledger behavior. Budget tracking, payment schedules, receipts, and
export remain outside the ledger's scope.

Expense amounts use integer paise in INR. The payment date is a calendar date
represented at UTC midnight in MongoDB and returned as `YYYY-MM-DD`. Date range
filters are inclusive. The list is ordered by payment date descending, then ID
descending. Filters affect the ledger rows, while the total and category
breakdown cover the whole wedding. Expenses are summed from stored records.

Admin and Manager reads and writes resolve the wedding from the session.
Creation records the current membership and rejects a replaced wedding.
Mutations use the wedding transaction guard and version checks for edits and
confirmed hard deletion. New event links must point to an active event in the
same wedding. An existing archived event can be retained or cleared.

## My Vendors and linked expenses

Admins and Managers maintain a manual vendor directory for their current
wedding. Each vendor may cover multiple wedding events and store an optional
agreed price in integer paise. New event links require active events in that
wedding. Existing links to archived events can be retained or removed.

Each recorded expense may link to one active vendor from the same wedding.
Archiving a vendor moves it to a read-only directory view. Existing payments
keep the archived vendor as a reference until the member unlinks or reassigns
them. Vendor archival and expense changes share the wedding transaction guard,
so they serialize with each other. Records created before vendor linking
remain usable with a null vendor.

Agreed prices are reference values. Paid-to-date figures come from summing
recorded expenses linked to each vendor, and the dashboard continues to sum
all expenses once. The ledger's vendor filter changes the displayed rows.
Vendor discovery, restoration, and automated schedules remain outside this
increment.

## Private wedding gallery

The owner chose a fresh S3-only gallery on 22 December 2026. This supersedes
the previous provider choices and 300-photo cap in the supplied designs.
Existing wedding guest switches and tokens remain in effect. The new
`s3_photos` collection excludes legacy data without deleting it. Admins and
Managers browse, filter, download and remove team gallery photos. Guest
uploads default to off. Closing uploads blocks reservations and confirmations.
Issued links can still write to private staging for up to ten minutes.

Gallery settings changes and team upload reservations include the wedding ID
rendered by the dashboard.
The service compares it with the wedding from the current session and returns
WEDDING_CHANGED (409) if the tab is stale. The current membership still
determines write access.

The browser sends JPEG, PNG, or WebP files directly to Amazon S3. The limit is
10 MiB per photo, 20 per batch, and 1 GB (1,000,000,000 bytes) per wedding.
The shared wedding lock serializes reservations and publication. READY and
DELETING count toward usage, as do PENDING rows until the ten-minute upload
deadline. A failed PUT requests cancellation. A cancelled row cannot publish.
After expiry, confirmation can retry for 24 hours if the staging object exists
and capacity is available again. Keep guest issuance at 60 per wedding per
15 minutes. Show the team used, reserved and available bytes across all filters.

Verify length, MIME, signature and a bounded Sharp decode of a single still
image (64 million pixels maximum). Copy the original under an ETag condition.
The team and guest media routes check access on every request and stream
private S3 content with no-store. Browsers receive no signed read URLs.
Removing a photo first persists DELETING. This hides the photo while keeping
its bytes charged. A team member can retry the same DELETE to finish S3
removal and persist DELETED after an interruption.

The private Mumbai development bucket allows CORS PUT with Content-Type only
from `http://localhost:3000`. Successful confirmations attempt staging cleanup.
The enabled lifecycle rule expires only `staging/` after two days.
Published `weddings/` objects never expire automatically. Ambiguous copies in
that prefix may still need reconciliation. Legacy data remains untouched.

## Guest photo review

The wedding creator must still be an Admin to manage guest access.
Other Admins and Managers can view and download team media. Admins can
approve and reject photos. Rejection keeps the photo private.

Guest upload and viewing switches are independent. Guest viewing queries and
image requests require READY and APPROVED in the token's wedding. The download
endpoint additionally checks the download switch. Viewable images can still be
saved by a browser. Guest responses omit contributor details, storage keys,
and storage credentials.

## Live Wedding

The PRD puts the YouTube player on the published wedding website. The owner
approved a standalone guest page for this increment. Admins and Managers use
`/app/live-wedding` and authenticated GET/PATCH requests to
`/api/wedding/livestream` to manage the current wedding's one YouTube link.
The server validates supported HTTPS YouTube URL formats and saves a canonical
watch URL. It checks the displayed wedding ID and current membership before
writing inside the existing wedding transaction.

The wedding record stores one randomly generated guest token. It stays stable
when the team changes the video or pauses and resumes guest viewing. The
uncached, non-indexed `/live/[token]` page serves the embed only for active
weddings with guest viewing enabled and a valid saved link. It shows a generic
unavailable state otherwise. The player request sends the site origin to
YouTube without the token path. Pausing the page affects subsequent requests.
YouTube controls existing playback, direct links, and embed availability.

## Remaining roadmap

The original scaffold-to-feature sequence is recorded in PROJECT_STATUS.md.
The following areas remain open. Confirm the next increment with the owner and
reconcile the relevant design contracts before implementing it.

- Release review: production provider setup and end-to-end checks for
  password-reset email, Gallery/S3, guest Watch Live, Notifications and
  tenant/role permissions, concurrency and rollback.
- Guest invitation and reminder email delivery, including the documented email
  job and scheduler decisions. Manual WhatsApp sharing is available.
- Google Places vendor discovery alongside the implemented manual vendor directory.
- Published wedding website and themes alongside the standalone guest livestream.
- Gallery QR sharing, and reconciliation of abandoned or orphaned storage objects.
- Retention/account-deletion procedures, security and performance review.

Apply security, isolation, responsive behavior, errors, and meaningful tests to
each owner-approved increment.

## Historical implementation notes

<details>
<summary>Initial scaffold, earlier implementation snapshot and UI milestones</summary>

These notes describe their original development stages. Use the
[current inventory](PROJECT_STATUS.md#current-feature-inventory) for current coverage.

## Agreed starting point

Confirmed with the project owner on 15 November 2026:

- This is a fresh build; the checkout initially contained only four design docs.
- Use npm with a committed lockfile.
- Use Tailwind CSS.
- Include basic checks and CI from the scaffold; expand tests with each feature.
- Run the scaffold without external credentials. Connect Atlas with authentication.

The accepted system baseline is one TypeScript Next.js application, explicit REST
route handlers, MongoDB Atlas/Mongoose, Zod, custom database sessions and cookies,
Amazon S3 media, Resend email, Google Places discovery, and Vercel hosting/cron. There is
no separate backend service. The initial scaffold introduced the foundation;
the sections below record the subsequent implementation increments.

## Earlier implementation snapshot

- A responsive public marketing homepage based on the approved minimalist Stitch
  desktop design, using Server Components for content and Tailwind-backed styles.
- Page-specific components and typed sample content in src/app/_components.
  The wedding dashboard, invitation, task, and RSVP previews use local sample data.
- The 18 November 2026 homepage styling update matches the auth screens with ivory
  surfaces, gold accents, blue actions, italic Newsreader headings, and DM Sans
  body text. src/app/homepage.module.css scopes these visual treatments to Home.
- Client Components handle mobile navigation and sign-out.
  Sign in links to /login. Start planning links to /signup. FAQ uses native details/summary.
- The homepage resolves its current session on the server. Authenticated visitors
  get My workspace and Sign out navigation, with Open workspace actions in the
  hero and closing section. Anonymous/expired sessions receive the sign-in/signup
  actions. Only a boolean reaches homepage Client Components. Reading cookies
  makes the homepage dynamically rendered; anonymous visits require no credentials.
- A Server Component signup page at /signup with an interactive form and scoped,
  Tailwind-backed CSS Module in src/modules/auth/components. The form provides
  shared client/server validation, password visibility, and a working registration
  request to POST /api/auth/signup.
- A matching working sign-in page at /login with email/password validation and password
  visibility. Both pages use AuthShell for their shared header, homepage link,
  ceremonial panel, footer, and responsive styling. Account links connect the pages.
- The public /terms and /privacy routes render static legal documents with a
  shared Server Component. Home, auth, and workspace Settings link to the same
  routes. Signup links are informational and do not record consent or change
  registration behavior.
- The homepage footer links to the shared contact email and the official
  Instagram profile. Its WhatsApp link prefills a message with the canonical
  public homepage URL and leaves recipient selection and sending to the visitor.
- Stitch wedding imagery in public/homepage and licensed, self-hosted Newsreader
  and DM Sans fonts in src/app/fonts. Runtime and builds require no Stitch credentials.
- Application origin validation with a local default and no required secrets.
- GET /api/health: Node.js liveness, returning { data: { status: "ok" } }, no-store.
- JSON success/error helpers. Unknown/internal errors expose generic messages.
- TypeScript strict mode, Biome, Prettier, and Vitest.
- Tests for configuration rejection and prevention of internal-error disclosure.
- GitHub Actions checks and production build with no provider credentials.
- Lazy server-only Mongoose connection, database configuration validation, and
  credential-free unit tests for connection reuse and recovery. The opt-in
  npm run db:check command verifies connectivity and database-user authentication.

Account creation, login/logout, database sessions, wedding creation/editing/archival,
and the protected dashboard at /app are implemented. Events, Tasks, and Guests have
working persistence and dashboard integration. Wedding Team, guest RSVP, password
reset, paid expenses, and the manual vendor directory are implemented. The
private Gallery uses Amazon S3, guest links, moderation,
and viewing/download controls. Live Wedding manages one YouTube link with an
account-free guest watch page. Notifications and Settings have dedicated routes.

Read [PROJECT_STATUS.md](PROJECT_STATUS.md) for feature status, recorded owner
acceptance, production verification, pending tests, and limitations. The
Wedding Website entry is hidden from navigation; the protected placeholder
remains. Published wedding websites/themes, Google Places discovery, automated
guest email delivery/reminders, and gallery QR sharing remain future scope.
Historical milestone sections below describe the state when those increments
were delivered; current source and later explicitly scoped decisions determine
the implementation.

## Database connection preparation

Approved as a separate authentication preparation step on 16 November 2026.
Mongoose is installed with the npm lockfile. src/server/config/database.ts validates
MONGODB_URI and an explicit MONGODB_DB_NAME when database access is requested.
The development database name is marry_mint_dev. Public page rendering, the
liveness endpoint, default tests, and production builds remain credential-free.

src/server/db/connection.ts shares the pending connection across concurrent
requests and development reloads. Failed initial attempts release the cache for a
later retry, and explicitly closed connections can reconnect. A one-shot close
listener invalidates the matching cached attempt. Transient disconnected events
and readyState 0 preserve the existing client so its driver can reconnect. Failed
initial attempts remove their close listener. Connections use a
maximum pool of 10, a zero minimum pool, and a 10-second server-selection timeout.
Command buffering, automatic collection creation, and automatic index creation
are disabled. Add models and deliberate index setup with authentication and later
domains. Driver connection errors are replaced with a message that omits secrets.

The opt-in npm run db:check uses Vitest's database mode to run only the read-only
connection integration check. It requires dedicated MONGODB_TEST_URI and
MONGODB_TEST_DB_NAME settings, accepts only marry_mint_dev or marry_mint_test,
and rejects NODE_ENV=production before opening a connection. Use a non-production
cluster and a database user restricted to the selected non-production database.
It never falls back to application database settings. The check calls the same
connection helper with the validated target, pings MongoDB, confirms a database
user is authenticated, and disconnects. Keep this separate from credential-free
npm run check and CI. Configuration labels cannot independently verify cluster
ownership; provision the dedicated URI and database-user permissions accordingly.

Live Atlas verification passed on 16 November 2026 after the private credentials
were corrected. The check confirmed connection reuse, ping, and an authenticated
database user. Model, index, and data-write verification will accompany the
features that introduce them.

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
adapt the approved desktop composition. Start planning now opens the signup UI;
Sign in now opens /login. Sample homepage preview controls are rendered
as static illustrations. Backend integrations remain separate feature milestones.

The invitation and organiser previews share guest-specific invited events from
the same sample data. Escape dismisses an open dialog before the mobile menu,
preserving focus restoration. Dark sections use a light keyboard-focus outline;
dialogs retain the blue outline on their light surface.

## Signup UI milestone

Approved on 16 November 2026 from Stitch project 13100345171131312670, screen
069887663e3746399711634f6ee71a17, Editorial Atelier Sign Up. The responsive page
preserves the form, ceremonial panel, and footer. Its header uses the shared
homepage Brand component with interlocking rings and matching typography after
the logo consistency correction on 16 November 2026. It reuses the
existing self-hosted fonts and adds no provider dependency. The Coming soon dialog
component moved to src/components because both public routes use it.

The original UI preview validated an eight-character letter/number password rule.
The registration milestone below supersedes that rule with the agreed 15-character
minimum. The owner removed the design's
Default, Focus, Loading, and Error demo controls on 16 November 2026.
Validation errors follow form submission. The registration milestone now connects
successful submission to account persistence and a database-backed session.

Signup fields and the submit button render disabled. A client mount effect enables
them after hydration attaches the submit handler. This blocks native credential
submission while JavaScript is unavailable or hydration is pending. The hydrated
form continues to prevent native submission and uses the documented REST endpoint.

Preview notices were removed as registration and sign-in became working features.

The approved screen's concierge, seating, complimentary invitation, and Udaipur &
London attribution copy is retained for visual review. These claims require content
review against V1 scope and confirmed business details. They establish no delivered
concierge, seating, pricing, or location capability.

On 16 November 2026, the owner requested removal of the design's Atelier wording.
Signup now uses Marry Mint branding, Create account, Creating your account, and
Already have an account throughout the form and footer.

## Sign-in UI milestone

The initial sign-in UI was added on 17 November 2026 to match signup. Its client-only
validation trims email and requires an existing password without applying signup
length/composition rules. Password characters are preserved exactly. The form
renders disabled until hydration attaches its submit handler. Valid submission
initially displayed preview feedback. The working login/logout milestone below
supersedes that preview behavior. Forgot password opens a Coming soon dialog.
An upfront notice above the fields explains the preview and requests sample
credentials. Both inputs reference the notice for assistive technology, and their
placeholders reinforce sample use.
Desktop/mobile homepage links and signup's Sign in link use /login. Create an
account links back to /signup. This increment adds no authentication endpoint,
session, database writes, or dependencies. The registration milestone below records
the subsequent agreement on authentication choices.

On 17 November 2026, the owner changed Return to Home on both authentication
pages to the homepage URL / without a section fragment, superseding the earlier
hero-targeted navigation choice.

## Scaffold acceptance

- A locked install, development server, welcome page, and liveness endpoint work.
- Formatting, lint, type checks, tests, and production build succeed independently.
- The production server serves the welcome page and health endpoint.
- No external credentials are required for this milestone.
- Invalid configured origins are rejected without disclosing their values.
- README/AGENTS commands match actual scripts and document PowerShell npm.cmd use.
- Existing source documents are preserved and no Git commit/push or deployment is
  part of this milestone.

</details>
