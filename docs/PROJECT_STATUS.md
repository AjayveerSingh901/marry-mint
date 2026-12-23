# marry-mint project status

New to this checkout? Start with the [repository guide](README.md) and the
[current feature inventory](#current-feature-inventory). Each milestone's
remaining work reflects its delivery date. Later milestones may resolve it.

Last updated on 23 December 2026. Development continues on `dev`.
The last recorded verified production deployment is `666fd9a` from 26 November.
Current production configuration and live deployment have not been rechecked.

## Delivery tracker

Follow the [five-stage workflow](DEVELOPMENT_WORKFLOW.md). Each row tracks
one change. Earlier checks do not imply owner acceptance or GitHub delivery.

| Work                      | 1. Implementation   | 2. Review   | 3. Fixes                | 4. Manual testing              | 5. Commit and push |
| ------------------------- | ------------------- | ----------- | ----------------------- | ------------------------------ | ------------------ |
| Documentation restructure | Complete            | Reviewed    | Corrected and rechecked | Guides checked, owner accepted | Authorized for dev |
| S3-only gallery           | Implemented locally | 12 findings | 12 fixes, checks passed | Partial coverage accepted      | Authorized for dev |
| Website and themes        | Planned             | Pending     | Pending                 | Pending                        | Pending            |
| Vendor discovery          | Planned             | Pending     | Pending                 | Pending                        | Pending            |
| Guest email automation    | Planned             | Pending     | Pending                 | Pending                        | Pending            |
| Gallery QR sharing        | Planned             | Pending     | Pending                 | Pending                        | Pending            |

[Where to resume](#where-to-resume) · [Progress summary](#progress-summary) ·
[Milestones](#completed-milestones) · [Maintenance](#maintaining-this-file)

## Current feature inventory

| Area                    | Implemented scope                                                    | Remaining work or verification                                                                   |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Homepage and legal      | Session-aware homepage, contact/social links, Terms and Privacy      | Legal retention and account deletion procedures; external application handoff and browser review |
| Authentication          | Signup, login/logout, seven-day sessions, expiring password reset    | Live password-reset email delivery                                                               |
| Wedding and dashboard   | Wedding creation, editing and creator archival; countdown and cards  | Broader authorization, concurrency and rollback review; signed-in redesigned layout retest       |
| Events and Tasks        | Event CRUD/archive; task CRUD, completion and date-only deadlines    | Remaining live event review                                                                      |
| Guests and RSVPs        | One private link per group, selected events, one editable group RSVP | Automated guest invitation and email reminder delivery; manual WhatsApp handoff retest           |
| Wedding Team            | Resend invitations, matching-account join, Admin membership controls | Broader membership and concurrency review                                                        |
| Expenses and Vendors    | Paid-only ledger, dashboard total, manual vendor directory and links | Linked-expense retest and vendor discovery                                                       |
| Private Gallery         | Private S3, guest link/settings, uploads and photo review            | Guest review, deletion, production storage and QR sharing                                        |
| Live Wedding            | YouTube link management and guest Watch Live                         | Playback with embeddable stream; guest sharing, pause and removal retest                         |
| Notifications, Settings | Overdue tasks, Admin photo review count, wedding settings links      | Signed-in role-specific Notifications and Manager Settings verification                          |
| Wedding Website         | Protected Coming soon page; hidden from navigation                   | Published website and themes                                                                     |

The public homepage uses illustrative sample content. The protected workspace
reads persisted wedding data. Events use Indian Standard Time with UTC storage;
task and expense calendar dates follow the documented date-only rules.

## Where to resume

- **S3 gallery and documentation** — Owner accepted the [manual results](#23-december-2026--s3-gallery-manual-verification)
  with the recorded gaps and authorized delivery to `dev`. Keep guest uploads on,
  viewing and downloads off, and preserve the local PNG.
- **Deployment hold** — `vercel.json` disables automatic Git deployments for
  `dev`. Revisit this setting only when the owner authorizes a release.

- Use the implemented routes and domain modules for the next owner-approved task.
  Inspect the relevant service, repository, model, contracts, and tests first.
- Review production access and provider configuration before claiming release
  readiness. The owner verified team invitation email and an authenticated
  Manager join on the pilot, as well as local Drive upload and guest photo review.
  Production S3, password-reset delivery, and guest livestream playback need
  their own verification.
- Run credential-free checks for code changes. Run dedicated live database and
  storage tests only when requested using the documented test configuration.
- The [application architecture](APP_ARCHITECTURE.md) records implementation
  boundaries, approved decisions and unresolved design questions. The original
  PRD, system, database and API documents retain the intended product scope.

## Progress summary

Entries below describe each milestone at delivery. Historical provider names
and working-tree labels do not describe the current checkout.

| Milestone                                | Status                                        | Completed        | Reference      |
| ---------------------------------------- | --------------------------------------------- | ---------------- | -------------- |
| Project scaffold                         | Complete                                      | 15 November 2026 | `3780c77`      |
| Public homepage UI                       | Complete                                      | 16 November 2026 | `07cfd22`      |
| Homepage auth-page colors and typography | Complete                                      | 18 November 2026 | This update    |
| Database connection preparation          | Complete                                      | 16 November 2026 | Working tree   |
| Signup UI                                | Complete                                      | 16 November 2026 | Working tree   |
| Sign-in UI                               | Complete                                      | 17 November 2026 | Working tree   |
| Account creation and initial sessions    | Complete                                      | 17 November 2026 | Working tree   |
| Login/logout and wedding setup entry     | Complete                                      | 17 November 2026 | Working tree   |
| Wedding creation and ADMIN membership    | Complete; manual flow verified                | 17 November 2026 | This update    |
| Simple wedding screens, edit/delete      | Complete; manual flow verified                | 17 November 2026 | This update    |
| Wedding edit replacement protection      | Implemented; automated verification           | 18 November 2026 | This update    |
| Wedding dashboard and workspace sidebar  | Complete; owner manual test passed            | 18 November 2026 | This update    |
| Wedding Events                           | Owner accepted; live review pending           | 19 November 2026 | This increment |
| Wedding Tasks                            | Owner accepted; manual lifecycle passed       | 19 November 2026 | This increment |
| Guest Management                         | Implemented; manual review pending            | 20 November 2026 | This increment |
| Wedding Team invitations                 | Owner verified delivery and acceptance        | 20 November 2026 | This increment |
| Wedding Team member management           | Implemented; manual review pending            | 20 November 2026 | This increment |
| Guest Invitations & RSVP                 | Owner accepted; manual RSVP flow passed       | 22 November 2026 | This increment |
| Private Vercel pilot                     | Owner verified primary flows                  | 23 November 2026 | marrymint.site |
| Password recovery                        | Owner accepted; automated checks passed       | 23 November 2026 | This increment |
| Dashboard task and guest card layout     | Owner accepted; Chrome review passed          | 23 November 2026 | This increment |
| Paid expenses and dashboard total        | Owner accepted; saves and totals verified     | 24 November 2026 | dev increment  |
| My Vendors and expense linking           | Owner accepted; linking retest pending        | 24 November 2026 | dev increment  |
| Manual WhatsApp RSVP reminders           | Owner accepted; WhatsApp handoff pending      | 24 November 2026 | dev increment  |
| Private Gallery and guest photo uploads  | Owner accepted; local R2 verified             | 24 November 2026 | dev increment  |
| Creator Drive and guest photo review     | Owner confirmed local upload and review       | 25 November 2026 | dev increment  |
| Wedding workspace Settings               | Admin Chrome review passed                    | 25 November 2026 | dev increment  |
| Live Wedding and guest Watch Live        | Link replacement verified in Chrome           | 25 November 2026 | dev increment  |
| Notifications and Needs attention        | Owner accepted increment; live review pending | 26 November 2026 | dev increment  |
| Wedding dashboard redesign               | Owner accepted increment                      | 26 November 2026 | dev increment  |
| Terms & Conditions and Privacy Policy    | Owner approved copy; draft label removed      | 27 November 2026 | This increment |
| Homepage contact and social links        | Owner accepted; local rendering verified      | 27 November 2026 | This increment |
| S3-only gallery                          | Local team upload and signed read verified    | 22 December 2026 | Working tree   |
| S3 review fixes                          | Stage 3                                       | 23 December 2026 | Working tree   |
| S3 manual verification                   | Partial coverage accepted                     | 23 December 2026 | Working tree   |
| S3 gallery and documentation             | Stage 5 authorized                            | 23 December 2026 | dev increment  |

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

### 16 November 2026 — Database connection preparation

**Status** — Complete. Changes are in the working tree.

Installed Mongoose with the npm lockfile. Added lazy, server-only validation of
MONGODB_URI and MONGODB_DB_NAME and a reusable connection that shares concurrent
attempts, survives development module reloads, retries after initial failures, and
reconnects after an explicit close. The selected development database name is
marry_mint_dev. Database operations use a capped connection pool and safe errors
that omit connection details. Model, collection, and index setup will accompany
the features that need them.

Added credential-free unit coverage for configuration rejection, connection reuse,
failure recovery, and error redaction. Added npm run db:check as an explicit,
read-only live check using the application connection helper. It pings MongoDB,
requires an authenticated database user, and disconnects. Default tests run
separately from this live check.

**Verification** — npm run check passed with 32 unit tests. The production build
passed with MongoDB environment settings deliberately blank. The first live check
reached anonymous local MongoDB. After the local configuration was updated, DNS
SRV and TXT lookups succeeded and Atlas initially rejected database-user
authentication with error code 8000. After the credentials were corrected,
npm run db:check passed. The live check confirmed Atlas connection, connection
reuse, ping, and an authenticated database user, then disconnected.

**Remaining work** — Continue with the agreed authentication screens and
account/session features. Model, index, and data-write verification will accompany
those features.

### 16 November 2026 — Signup UI

**Status** — Complete. Changes are in the working tree.

Implemented the approved Editorial Atelier Sign Up screen from Stitch with a
blue/gold header, signup form, ceremonial panel, footer, and responsive layout.
Homepage Start planning links open /signup. The form includes password visibility,
name/email/password validation, focus on the first invalid field, accessible
feedback, and the approved Default, Focus, Loading, and Error previews. Shared
Coming soon dialogs cover Sign in and footer actions.

**Verification** — Formatting, lint, type checking, 44 unit tests, and production
build passed. Browser checks covered homepage navigation, valid and invalid form
submission, password visibility, state controls, dialog Escape/focus restoration,
and layouts at 320, 390, 768, 1024, 1280, and 1440 pixels without horizontal
overflow. Validation has 12 new unit cases. Browser interactions were checked
manually through automation; component regression tests remain upcoming.

**Remaining work** — Implement account creation, password hashing, authentication
endpoints, database models/indexes, sessions, and the matching sign-in screen in
subsequent increments. Password reset follows those features. The eight-character
letter/number rule currently follows the preview copy; agree final authentication
policy before backend work. Concierge, seating, complimentary invitation, and
location attribution copy from the approved screen still needs content review
against V1 scope and confirmed business details.

### 16 November 2026 — Shared logo correction

Updated signup to use the homepage's interlocking-ring logo, wordmark, and tagline
through one shared Brand component. The homepage header, homepage footer, and
signup header now reuse that component. Removed the separate signup emblem and
duplicate brand styling.

Following the owner's copy review, removed Atelier from the signup badge, submit
and loading labels, sign-in prompt, and copyright. These now use Marry Mint and
plain account terminology.

**Verification** — Formatting, lint, type checking, all 44 unit tests, and the
production build passed. Browser inspection confirmed matching header branding
on the homepage and signup through the Start planning navigation.

### 16 November 2026 — Signup preview controls removed

Removed the Interactive state controls section and its Default, Focus, Loading,
and Error buttons at the owner's request. Removed their demo state and unused
styles. Form submission still validates inputs and focuses the first invalid
field. Password visibility and account-creation preview feedback remain available.

**Verification** — Formatting, lint, type checking, all 44 unit tests, and the
production build passed. A local HTTP check returned 200, confirmed the submit
label, and confirmed the demo-controls heading was absent.

### 16 November 2026 — Signup and connection lifecycle fixes

**Status** — Complete. Changes are in the working tree.

Disabled signup fields and submission until client hydration activates the local
handler. Added a server-rendering regression test for disabled credential fields
and the submit button. Changed MongoDB cache invalidation to use an explicit close
event or failed initial attempt. Transient disconnections retain the reconnecting
client across requests and module reloads. Failed attempts remove their listeners.

**Verification** — npm run check passed with 46 tests, including server-rendered
submission blocking, transient disconnect reuse across module reloads, explicit
close/reconnect, and failed-attempt listener cleanup. Production build and
git diff --check passed. Browser verification confirmed the hydrated form enables
its controls and handles Enter with local preview feedback at /signup.

**Remaining verification** — The MongoDB outage path uses mocked lifecycle events.
Live Atlas outage simulation and a JavaScript-disabled browser session remain
unverified. Server-rendered markup is covered by the credential-free test suite.

### 16 November 2026 — Return to Home navigation

Changed signup's Return to Home link to /#hero and added the hero anchor. Browser
verification followed Start planning in the homepage closing section to signup,
then Return to Home, confirming the hero was visible. Formatting, lint, type
checking, all 46 tests, and production build passed.

### 17 November 2026 — Sign-in UI

**Status** — Complete. Changes are in the working tree.

Added /login matching signup through a shared AuthShell and the existing styles,
logo, ceremonial panel, and footer. Includes email/password fields, password
visibility, accessible field errors, focus on the first invalid field, a password
reset Coming soon dialog, and Create an account navigation. Homepage desktop and
mobile Sign in links and the signup Sign in link now open /login. Both pages keep
Return to Home pointed at the hero. Sign-in accepts an existing nonempty password
without applying signup composition rules. Controls remain disabled until
hydration prevents native credential submission. Valid submission shows explicit
preview feedback.

**Verification** — npm run check passed formatting, lint, type checking, and all
54 tests. Added seven sign-in validation cases and a server-rendering regression
test for disabled credential fields and submit before hydration. Production build
passed with /login and /signup prerendered. Local HTTP checks returned 200 for
homepage, signup, and login and confirmed their account-navigation links, hero
return target, Welcome back heading, and password-reset control.

**Remaining work** — Working registration, login/logout, password hashing,
database sessions, and password reset follow in separate increments. The earlier
authentication policy proposals remain unconfirmed. Interactive browser and
responsive visual verification of the new page remain unverified.

### 17 November 2026 — Homepage return link adjustment

Updated the shared Return to Home link used by signup and sign-in to / at the
owner's request, superseding the earlier /#hero target.

**Verification** — Formatting, lint, type checking, all 54 tests, production build,
and git diff --check passed. The shared link target was inspected in source;
interactive browser navigation was unverified for this adjustment.

### 17 November 2026 — Sign-in preview disclosure

Added an upfront preview notice above the sign-in fields asking visitors to use
sample credentials. Email and password inputs reference the notice through
aria-describedby, and placeholders reinforce sample use. Added a regression test
for disclosure before the form and accessible input associations.

**Verification** — Formatting, lint, type checking, all 55 tests, production build,
and git diff --check passed. Verification covered source and automated checks;
interactive browser review remains unverified for this copy adjustment.

### 17 November 2026 — Isolated database check and signup disclosure

Required dedicated MONGODB_TEST_URI and MONGODB_TEST_DB_NAME settings for db:check,
with no fallback to application settings. The guard accepts marry_mint_dev or
marry_mint_test and rejects production execution before connecting. Provision a
development/test URI and a user restricted to that database. Updated .env.example
and README with the required settings.

Extracted the upfront auth preview notice for reuse on signup and sign-in. Signup
now requests sample credentials above the fields, with accessible descriptions
on the form and each input. Sample placeholders reinforce the notice.

**Verification** — npm run check passed formatting, lint, type checking, and all
67 tests. Production build and git diff --check passed. A database-mode invocation
with an empty dedicated URI and production database name failed in setup with the
expected guard error, before the connection test body ran. Regression tests cover
dedicated-target validation, production rejection, secret redaction, and signup
disclosure before credential fields with accessible input associations.

**Remaining verification** — Live Atlas verification and interactive browser
review remain unverified for these changes. The dedicated target requires local
configuration before the live check can connect.

### 17 November 2026 — Account creation and initial sessions

**Status** — Complete. Changes are in the working tree.

Connected /signup to POST /api/auth/signup with shared strict validation, the
agreed 15-character password minimum, passphrase support, and real submitting and
error states. Successful signup opens a small session-protected /account-created
screen. Sign-in remains a clearly disclosed UI preview.

Added Argon2id password hashing, unique normalized email storage, fixed seven-day
server sessions, HMAC-SHA-256 token hashes, and HttpOnly cookies. User and session
creation share a transaction. Added same-origin JSON/body guards and shared MongoDB
signup rate counters. Required collections and indexes initialize before writes.

Configured the ignored local session secret and a dedicated marry_mint_test target
on the existing development Atlas cluster at the owner's request. Added isolated
auth:check coverage with cleanup scoped to its generated accounts and sessions.

**Verification** — Formatting, lint, type checking, and 110 credential-free tests
passed. All three isolated Atlas integration tests passed, verifying real Argon2id
hash verification, session lookup/expiry, one account/session under concurrent
normalized-email signup, and transaction rollback when session persistence fails.
An initial Atlas connection timeout resolved on a diagnostic connection and retry.

Production builds passed, including a run with database and session credentials
deliberately blank. The local review server returned 200 for /signup with the
updated password policy and working-registration form. An isolated production
HTTP smoke check passed for signup
rendering, the password-policy text, unsigned confirmation redirect, registration
201 response, secure HttpOnly cookie, authenticated confirmation rendering,
duplicate-email 409, and exclusion of the session secret from rendered output.
The first HTTP check exposed an internal request URL mismatch; validation now uses
the configured browser Origin and Host, and the repeated smoke check passed.
Integration and HTTP checks removed only their generated users and sessions.

**Remaining work** — Working login/logout, password reset, and wedding onboarding
follow separately. Initial rate
limits are 60 valid attempts/minute globally and five per email per 15 minutes.

### 17 November 2026 — Manual signup verification

**Status** — Signup and initial session verified in Google Chrome at localhost:3000.

**Verification** — The form rejected blank fields, a whitespace-only name, a
malformed email, a 14-character password, a 121-character name, an email over 254
characters, and a 129-code-point password. The password visibility toggle worked.
A synthetic account registered with a passphrase containing spaces. The protected
confirmation page redirected before signup and showed the account after signup
and refresh. An uppercase duplicate email was rejected after a 15-code-point
password passed validation.

**Remaining work** — Sign-in still displays its preview notice. Logout has no
browser control or endpoint in this build, so session revocation could not be
verified. The synthetic account was left in the local development environment.

### 17 November 2026 — Login/logout and wedding setup entry

**Status** — Complete. Changes are in the working tree.

Connected sign-in to Argon2 password verification and database sessions. Added
generic credential errors, login rate limits, session logout, and cookie clearing.
Both signup and sign-in now open /app. Signed-out access redirects to /login;
signed-in visitors to signup/login return to /app. The previous account-created
route redirects to /app. Authentication navigation starts a fresh document.

The owner selected a wedding setup entry with Create a wedding and Join a wedding
options as the destination. Those options currently give Coming soon feedback;
wedding persistence and invitation acceptance follow in the next feature.

The owner requested application-database use and Compass inspection. Verified
marry_mint_dev in Compass with users, sessions, and auth_rate_limits collections.
Browser review uses a generated review account in this application database.
Default automated tests remain credential-free; isolated live checks were unused.

**Verification** — Formatting, lint, type checking, 132 credential-free tests,
and production builds passed, including a build with database and session settings
deliberately blank. Browser checks on the application database covered
signup to /app, signed-in login-page redirect, sign out to /login, rejected private
access after logout, generic wrong-password feedback, and successful sign-in to
the same wedding setup entry. Create/Join dialogs and Escape dismissal were
checked. Layouts at 320, 390, 768, and 1280 pixels had no horizontal overflow.

Production HTTP checks on the application database verified invalid credentials,
login cookie creation, private entry rendering, signed-in redirects, logout cookie
clearing, rejection of a revoked session, and unauthorized repeated logout.
Logging out the HTTP session preserved the separate browser session. A stale
development-server handler was restarted and the browser flow rechecked. Restored
Compass and opened marry_mint_dev, confirming the application collections. Removed
only the generated review account and its sessions after verification.

**Remaining work** — Password reset, wedding persistence, memberships, and invitation
acceptance. Login thresholds are 60 attempts/minute globally and ten per email per
15 minutes. These limits can be adjusted after review.

### 17 November 2026 — Authentication quota ordering fix

Changed signup and login to check email-specific limits before charging their
sitewide quotas. Added regression coverage for concurrent retries from a throttled
email, verifying the shared count stays at the accepted-attempt total and an
unrelated email can still proceed.

**Verification** — Formatting, lint, type checking, all 134 credential-free tests,
production build, and git diff --check passed. Regression cases cover both flows
with 80 concurrent email-throttled retries and a subsequent unrelated request.
Verification used source and automated checks. Live database checks were unused.

### 17 November 2026 — Session-aware homepage navigation

Updated the homepage to validate its session on the server and pass a boolean to
the header. Signed-in visitors see My workspace and Sign out in desktop/mobile
navigation. Hero and closing actions open the workspace. Anonymous and expired
sessions receive Sign in and signup actions. Personal account details are excluded
from homepage props and markup. The homepage now renders dynamically.

**Verification** — Formatting, lint, type checking, 137 tests, production build,
and git diff --check passed. Application
database HTTP checks verified anonymous navigation, signed-in workspace/logout
actions, absence of sign-in/signup links while authenticated, and restored public
navigation after logout. Removed only the generated review account and its sessions.
Browser automation timed out, so interactive visual verification remains pending.

### 17 November 2026 — Wedding creation and ADMIN membership

**Status** — Implemented. Live and interactive visual review pending.

Fetched the owner's Create Your Wedding screen from Stitch and adapted it to the
signup page's blue-and-gold colors, shared logo, typography, and form styling.
Added /app/wedding/new with required names, date, manual location, and editable
time zone, plus optional title and description. Included validation, first-error
focus, hydration-safe submission, pending state, and retry feedback that retains
entered details. The optional section opens when its invalid field needs focus.

Added POST /api/wedding, wedding/membership models, indexes, storage initialization,
and a transaction creating the wedding and first ADMIN together. Unique membership
constraints prevent multiple weddings for one user. Reads resolve the session and
current membership before loading saved details. Existing members return to /app;
login reports hasWedding from current membership. Ordinary DTOs exclude gallery
tokens. API section 108's explicit recoverable-token exception governs gallery
storage. Sharing and publication remain disabled.

**Verification** — npm run check passed formatting, lint, type checking, and all
165 tests. New coverage verifies calendar dates, time zones, required fields,
ownership injection rejection, hydration-safe submission, session authorization,
membership lookup, transaction participation, duplicate membership handling,
slug collision retry, persistence constraints, and safe API errors. Tests verify
both writes use the same transaction, duplicate-key mapping, and unique-index
declarations. Actual transaction rollback and concurrent writes remain unverified.
A webpack production build passed.
The default Turbopack build failed while starting its CSS worker with exit code 0.
Local HTTP checks confirmed signed-out /app/wedding/new redirects to /login and
/signup returns 200. The attempted application-database flow check stopped before
creating records because Atlas reported ReplicaSetNoPrimary with TLS handshake
errors. The browser review tool timed out. No live wedding writes were verified.

**Remaining work** — Complete live creation, concurrency/rollback, tenant-isolation,
return-after-login, and responsive browser review when database/browser access is
available. Member invitations/joining, password reset, and planning modules follow
in separate increments.

### 17 November 2026 � Simple wedding screens, editing, and deletion

**Status** � Implemented; live and interactive visual review pending.

Replaced the large wedding hero and photo with a compact details card and smaller
headings, retaining blue/gold branding on warm ivory. Users without a wedding now
open creation directly after signup/login. Added prefilled editing and authorized
PATCH updates that preserve the public slug and existing location metadata.

Date inputs explicitly separate day, month, and year in both forms; saved calendar
dates display without a time-zone shift. Added a friendly time-zone selector with
India as the default. Existing stored dates are not rewritten automatically.

Added an ADMIN-only Delete wedding action with confirmation. Its API archives the
wedding, disables sharing, and removes memberships in the same transaction before
returning to creation. A stale confirmation cannot delete a replacement wedding.
No real user wedding was deleted during verification.

**Verification** � Formatting, lint, type checking, and credential-free unit tests
cover date display/prefill, edit authorization and validation, deletion permissions,
stale requests, retries, transaction participation, and same-origin API behavior.
npm.cmd run check passed all checks and 188 tests across 29 files.
npx.cmd next build --webpack succeeded after retrying outside the sandbox when
Windows denied creation of a generated .next directory. The default Turbopack
CSS-worker failure remains an environment limitation. The development server
reported Ready on localhost:3000. Subsequent HTTP smoke checks timed out
from this tool environment, so current reachability was not verified.

**Remaining work** � Live create/edit/delete and rollback verification against the
configured application database, plus interactive desktop/mobile and dialog focus
review. Earlier Atlas TLS/primary-discovery errors blocked live wedding checks.
Member invitations, password reset, and planning features remain later increments.

### 17 November 2026 � Manually entered wedding time

**Status** � Implemented, with live persistence and interactive review pending.

Replaced the time-zone selector and saved time-zone display with an optional
Wedding time field. Create/edit accept local hours and minutes, retain the entered
clock time, prefill it on editing, and allow clearing it. Existing weddings without
a saved time display To be decided. Added optional weddingTime to validation,
persistence, and authorized reads. Existing timeZone metadata is retained in the
backend as described in APP_ARCHITECTURE.md.

**Verification** � Pending final checks for this increment. Credential-free tests
cover valid/invalid times, midnight, blank and older values, editing/clearing,
persistence arguments, readback, and display without conversion.

**Remaining work** � Live database persistence and interactive browser review.

### 17 November 2026 � Recurring sign-in connection failure

**Status** � Connection fix verified. Owner sign-in confirmation pending.

Diagnosed repeated sign-in HTTP 500 responses after roughly ten seconds. Direct
read-only connections to the configured application database reproduced Atlas
TLS/primary-selection failures. Two repeated IPv4 connections succeeded. Set the
shared MongoDB connection to IPv4 and restarted the development server.

**Verification** � npm.cmd run check passed formatting, lint, type checking, and
205 tests. The connection test checks the IPv4 setting. A synthetic invalid login
through the running app returned INVALID_CREDENTIALS (401), demonstrating database
access through the sign-in endpoint. It created no account or session. The
webpack production build passed.

**Remaining work** � Confirm successful sign-in with the owner's account and
observe whether the environment remains stable over longer use.

### 18 November 2026 — Reject edits from a replaced wedding

Edit submissions include expectedWeddingId from the wedding originally opened.
The strict PATCH contract requires a valid ID and actual editable fields. The
repository checks the ID against current membership before updating. A mismatch
returns WEDDING_CHANGED (409), and the form asks the user to reopen editing. The
precondition is excluded from saved fields. Tenant access still comes from the
authenticated membership.

**Verification** — npm.cmd run check passed formatting, lint, type checking, and
all 213 tests. npx.cmd next build --webpack passed. Regression coverage includes old edits
after replacement for ADMIN and MANAGER, missing/malformed preconditions,
ID-only requests, matching-wedding updates, and the API conflict response.

**Remaining work** — Live two-tab reproduction and interactive browser review.

### 18 November 2026 — Manual wedding-flow verification

**Status** — Live creation, editing, and confirmed deletion verified in Chrome on
localhost:3000.

**Verification** — A dedicated synthetic account opened wedding creation after
signup. Empty and whitespace-only required fields were rejected. With valid
names/location, 31 February 2027 was rejected. Creating a wedding dated 29 February
2028 with optional title/description succeeded. Blank time displayed To be decided.
Reopening creation redirected to the saved wedding. Edit fields were prefilled,
and leaving edit discarded an unsaved name change. Saved name/location/date changes
and midnight displayed correctly after refresh. Midnight prefilled on reopening
edit, and clearing it restored To be decided. Signing out and back in returned to
the saved wedding. The details and forms were visually reviewed in the available
Chrome window, approximately 780 pixels wide.

The delete dialog opened with Keep wedding as its initial focus, followed by Delete
wedding on Tab. Escape closed it and restored focus to the trigger. Keep wedding
also cancelled deletion, and a refresh retained the saved wedding.

After explicit owner confirmation, Delete wedding returned to a blank creation
form. Refresh and direct visits to /app and /app/wedding/edit continued to open
/app/wedding/new. The account remained signed in. Database archival fields and
membership removal were not independently inspected.

**Remaining work** — Mobile-width review, MANAGER/tenant isolation, stale-tab
replacement, concurrent writes, and transaction rollback were not manually tested.
The synthetic account wedding-qa-mwlm4i5w@example.com remains in the configured
application database. QA Wedding – Leap Day was deleted through the application’s
archival flow. No application code was changed.

### 18 November 2026 — Homepage colors and typography

Matched the homepage to the signup/sign-in palette with warm ivory surfaces,
gold accents, blue buttons, dark navy text, italic Newsreader headings, and
DM Sans body text. A homepage-scoped CSS Module provides the styling. The existing
content, images, section order, spacing, responsive layout, and actions are retained.
The light closing section and footer use blue keyboard-focus outlines.

**Verification** — npm.cmd run check passed formatting, lint, type checking, and
213 tests. npx.cmd next build --webpack passed. The in-app browser preview showed
the updated hero and closing/footer at approximately 750 pixels wide. Additional
desktop and narrow mobile visual review remains available for follow-up.

### 18 November 2026 — Wedding dashboard and workspace sidebar

**Status** — Implemented. Manual dashboard/navigation checks passed.

Fetched the owner's desktop and mobile dashboard screens from Stitch. Added the
cream/gold dashboard with saved couple, date/time, location, and a calendar-day
countdown. Reused the current logo and working edit/delete actions. The countdown
handles the wedding day and past weddings, and uses the saved wedding time zone
internally. The entered clock time displays without conversion.

Added the shared desktop sidebar and mobile modal drawer. All thirteen requested
destinations have navigation, with twelve future sections opening protected Coming
soon pages. Unknown sections return 404. Dashboard and section pages resolve the
current session and membership, and users without a wedding open creation.
Upcoming celebrations remains an empty state. Sample venue, ceremony, verification,
Atelier, timezone-display, and cloud-sync claims from the exports are omitted in
favor of saved application data and the owner's prior preferences.

**Verification** — npm.cmd run check passed formatting, lint, type checking, and
237 tests. Coverage includes direct-page authorization, all future destinations,
unknown routes, date/time display, ADMIN-only deletion controls, and countdown
behavior across time zones, leap days, DST, today, and past dates. The final webpack
production build passed. Live read-only HTTP checks confirmed health 200,
signed-out redirects to /login for /app, /app/events, and /app/settings, and a
404 response for an unknown section.

**Manual verification, 18 November 2026** — Used the existing signed-in Admin
session in Google Chrome at localhost:3000. Saved couple, date, time, location,
and the 402-day countdown to 25 December 2027 displayed correctly. Reviewed the
desktop layout at approximately 1536 pixels, compact layout at 780 pixels, and
393 × 852 iPhone 16 emulation. Phone cards stacked without visible horizontal
overflow in the reviewed area. All twelve future sidebar destinations opened the
matching Coming soon page, and Return to dashboard worked. Lower desktop links
were reachable by scrolling the sidebar. Active desktop destinations highlighted.
The drawer initially focused Close, closed with Escape and restored trigger
focus, and closed after Events navigation. All destinations were visible in the
phone drawer, and selecting Settings opened its matching page and closed it.
An isolated signed-out Chrome window redirected /app, /app/events, and
/app/settings to /login. An unknown section displayed 404. The original signed-in
window was left on /app. No wedding data was changed.

**Remaining work** — MANAGER/tenant-isolation checks, the no-wedding guard in this
increment, today/past-date countdown behavior, and live breakpoint changes while
the drawer is open were not manually exercised. Events, Tasks, Guests,
invitations/RSVP, team management, vendors, expenses, website, gallery, livestream,
notifications, and settings are future features.

### 18 November 2026 — Owner acceptance of the dashboard increment

**Status** — Owner-reported manual test passed. Approved for commit and push to dev.

The owner reviewed the application and confirmed that manual testing passed for
the completed increment. This acceptance covers the delivered dashboard and
workspace navigation alongside the wedding flows and homepage styling prepared
in this update. The existing verification records above retain the detailed scope
of automated checks and browser review.

**Verification** — The latest implementation checks passed formatting, lint,
type checking, and all 237 tests. The webpack production build passed. The owner's
manual-test confirmation supplements those checks. It does not establish coverage
of every remaining edge case recorded in earlier milestones.

**Remaining work** — Broader MANAGER/tenant-isolation, concurrent-write/rollback,
and stale-tab live checks remain as recorded above. Future sidebar sections are
Coming soon destinations. Events is the next planned feature increment.

### 19 November 2026 — Wedding Events

**Status** — Implemented. Authenticated live flow and visual review pending.

Fetched the owner's four Events screens from Stitch and implemented date-grouped
cards, empty state, separate add/edit pages, optional ceremony presets, manual
day/month/year and clock times, optional end date/time, venue/address, description,
and dress code. Presets preserve a custom event name. Optional details can be
cleared. Overnight events are supported. Indian local time is converted to UTC
storage and rendered in IST, following the owner's India-only event decision.

Added the Events domain, persistence/index preparation, authorized list/single
reads, create/update/archive REST endpoints, same-origin body guards, and strict
input validation. Services derive tenant access from session/membership. Creation
requires the opened wedding's precondition. Version checks prevent stale event
edits and archives. Transactions recheck membership and the active parent wedding.
Archival retains records, removes them from active lists, and is retry-safe.
The dashboard now shows the next three upcoming active celebrations, with a real
Add event action for an empty itinerary. Other future sidebar features stay deferred.

**Verification** — Formatting, lint, type checking, and all 284 credential-free tests
passed, including the final optional-clear feedback adjustment. Coverage includes
IST/UTC midnight and leap dates, overnight/end ordering, merged partial edits,
optional clearing, tenant scoping, removed memberships, parent archival, atomic
version conflicts, repeated archive, same-origin/API errors, and page guards.
The webpack production build passed. Live HTTP checks returned health 200,
redirected signed-out /app/events and /app/events/new to /login, and returned 401
for signed-out GET /api/events.

**Remaining work** — Authenticated create/edit/archive persistence, live conflicts
and rollback, and responsive browser/keyboard verification. Computer Use stopped
its review because it could not confidently identify the current Chrome URL on
Windows. No authenticated live event writes were verified in this increment.
Cover uploads and the other planning features remain future work.

### 19 November 2026 — Events visual styling

Matched Events list, create/edit forms, and archive dialog to the sign-in palette
and typography: warm borders, cream inputs, muted gold presets, blue actions,
and italic serif headings. Layout, content, and event behavior are unchanged.
**Verification** — Formatting, lint, type checking, all 284 tests, and the webpack
production build passed. Owner visual review remains pending.

The owner's follow-up screenshot identified the Events overview/empty state for
closer sign-in styling. Its cards now use the sign-in blue-to-gold top accent,
warm borders and soft shadow, with matching introduction and button typography.
Saved-event cards share that treatment. Content, navigation, and behavior are retained.
The follow-up also passed formatting, lint, type checking, all 284 tests, and the
webpack production build. Visual acceptance remains pending.

A subsequent Chrome inspection confirmed the styles were loading, but the white
card treatment did not convey the sign-in editorial panel's warm palette. The
Events overview now uses that panel's exact cream/gold gradient and border on
empty-state and saved-event cards. This remains a styling-only adjustment.
Formatting, lint, type checking, all 284 tests, and the webpack production build
passed after the palette correction. Final visual acceptance remains pending.

### 19 November 2026 — Wedding Tasks

**Status** — Implemented. Owner manual review pending.

Fetched all four Tasks designs from Stitch and implemented the protected Tasks
list, separate add/edit screens, empty states, All/To do/Completed filters with
counts, newest-first pagination, completion/reopening, and a confirmed permanent
delete dialog. Kept the shared workspace navigation and approved cream/gold/blue
palette. Excluded sample tasks, images, simulation controls, and autosave claims.

Added required titles, optional notes, optional wedding event links, and optional
date-only deadlines. Dates use the wedding timezone for midnight-to-UTC conversion
and display; unchanged instants preserve precision. Archived event links can be
retained or cleared. Dashboard Upcoming tasks displays the nearest three dated
incomplete tasks, including overdue deadlines, with working list/create links.

Added server-only Task persistence and REST APIs with session/membership scoping,
strict inputs, same-origin body guards, stale-wedding creation preconditions,
version checks, server-owned completion timestamps, and transaction checks for
membership, active wedding, and new event links. Shared workspace authorization
and dashboard orchestration keep both dashboard panels on the same tenant.

**Verification** — Formatting, lint, type checking, all 338 tests, and the webpack
production build passed, including the final browser-filter recovery adjustment.
Tests cover date/timezone and leap-day rules, valid input boundaries, tenant and
event scoping, removed memberships/archived weddings, stale versions, atomic
conflicts, completion timestamps, optional clearing, pagination, route errors,
pre-hydration disabled controls, and page authorization.
Local HTTP checks returned health 200, redirected signed-out /app/tasks and
/app/tasks/new to /login, and returned 401 for signed-out GET /api/tasks.

**Remaining work** — Owner review of responsive visuals, keyboard/dialog behavior,
and live create/edit/complete/reopen/delete persistence. Chrome was minimized and
the owner chose to review later. No authenticated live task writes or isolated
database checks were run. Live transaction rollback/concurrency remain unverified.
Assignments, priorities, reminders, and additional statuses remain deferred.

### 19 November 2026 — Manual Tasks lifecycle verification

**Status** — Authenticated task lifecycle checks passed in Google Chrome on
localhost:3000 against the configured application database.

**Verification** — Blank and whitespace-only titles were rejected, as was
31 February 2027. A synthetic general wedding task saved with notes and a
29 February 2028 deadline, appeared in the list with correct filter counts, and
appeared in dashboard Upcoming tasks. Edit prefill retained the date and notes.
Updating title/notes and changing the deadline to 18 November 2026 persisted and
displayed Overdue in both list and dashboard. Completing the task changed counts
to zero To do and one Completed, recorded a completion date, and removed it from
dashboard upcoming tasks. Reopening reversed those counts, emptied the Completed
filter, and restored the overdue dashboard entry. Both filtered empty states worked.

Clearing all date parts and notes persisted after reopening. During this check,
navigation occurred while an earlier save was still in flight. Retrying from the
older loaded form produced the expected stale-version warning with entries
retained. Reopening confirmed the first save had committed its cleared values.
This exercised stale-form handling, not a controlled concurrent transaction test.

The deletion dialog opened on Keep task, Tab moved to Delete task, Escape closed
it and restored trigger focus, and Keep task also cancelled. After explicit owner
approval, confirmed permanent deletion returned to a zero-count empty list.
The deleted edit URL returned 404. Chrome was left at /app/tasks. The synthetic
task was removed and no application code was changed.

**Limitations** — The current wedding had no active event options, so linking or
clearing an event was not exercised. Pagination, MANAGER/tenant isolation,
signed-out task guards, rollback, and controlled concurrent writes remain
unverified manually. Forms, list, and dialog were reviewed around 780 pixels wide;
the list was also viewed in an existing 393-pixel device preview at reduced scale,
which does not establish complete phone visual acceptance. No isolated live
database checks or independent database-record inspection were run.

### 19 November 2026 — Owner acceptance of Events and Tasks

**Status** — Owner accepted the current increment and explicitly authorized commit
and push to dev after updating this project status.

This increment includes Events list/create/edit/archive, the approved Events
palette refinements, Tasks list/create/edit/complete/reopen/delete, and both
upcoming dashboard panels. The manual Tasks lifecycle verification above remains
the detailed record of browser checks performed.

**Verification** — The latest implementation checks passed formatting, lint,
type checking, all 338 tests, and the webpack production build. Signed-out local
HTTP checks passed as recorded above. This acceptance adds no new automated or
live database verification.

**Remaining work** — Event lifecycle review, task event-link review, broader phone
and keyboard acceptance, MANAGER/tenant isolation, and controlled concurrency and
rollback checks remain limited to the coverage recorded in earlier milestones.

### 20 November 2026 — Guest Management

**Status** — Implemented. Manual review pending.

Adapted the four owner-created Stitch designs into a responsive guest list,
add/edit forms, a confirmed deletion flow, and a dashboard summary. Guest groups
support search by name, email, or phone, event and read-only RSVP filters,
pagination, optional contact details and planner notes, a maximum party size,
and selection of wedding events. The dashboard totals guest groups and party
limits from saved data.

Guest REST and page reads resolve scope from wedding membership. Mutations check
active events, reject stale versions, and preserve recorded attendance. Each
group stores a stable invitation secret excluded from ordinary guest responses.

**Verification** — Formatting, lint, type checking, all 343 tests, and the
webpack production build passed. Local signed-out guest pages redirected to
login and the guest API returned 401.

**Remaining work** — Authenticated browser and database flow review, including
mobile layout, event links, and live concurrency. Public invitation sharing,
RSVP submission, delivery, and reminders remain future increments.

### 20 November 2026 — Wedding Team invitations

**Status** — Implemented. Live delivery and authenticated acceptance review
pending.

Adapted the four Stitch designs into the team roster, paginated pending
invitations, invite form, revoke confirmation, and recipient page. Admins can
invite as Manager or Admin and revoke pending invites. Managers can view the
roster. Invitees sign in or register, return to the invite, and join with the
matching email. The recipient flow covers expired, canceled, used, wrong-account,
and existing-membership cases.

Added server-side Resend delivery, hashed tokens with a seven-day expiry,
duplicate pending-invite protection, and transactional membership acceptance.

**Verification** — Formatting, lint, type checking, all 358 tests, and the
webpack production build passed. Local HTTP checks verified sign-in redirects
for the team pages, 401 responses for signed-out member APIs, and the invalid
invitation page and API, including private cache and no-referrer headers.

**Remaining work** — Configure an accessible app origin and a verified Resend
sender and API key, then verify real delivery and signed-in browser flows.
Manager/Admin permissions and transaction races require live review.
Role changes and member removal are deferred.

### 20 November 2026 — Wedding edit and deletion permissions

**Status** — Implemented. Admins can edit wedding details. Only the Admin who
created the wedding can archive it. Managers can see wedding details and continue
using their existing planning features. The dashboard, direct edit page, and
wedding API enforce these permissions.

**Verification** — All 360 tests and the webpack production build passed.
Coverage includes Manager edit denial, deletion denial for an Admin who did not
create the wedding, direct edit-page access, dashboard actions, and the existing
stale-wedding guards.

**Remaining work** — Authenticated browser review with each role. Changing an
existing member's role is a separate feature.

### 20 November 2026 — Wedding Team member management

**Status** — Implemented. Admins can change current members between Manager and
Admin or confirm membership removal. Pending invitations use Revoke. The wedding
creator is protected and the wedding must retain at least one Admin.

**Verification** — All 365 tests and the webpack production build passed. Local
HTTP checks denied signed-out and cross-origin membership changes.

**Remaining work** — Authenticated browser review and live concurrency checks.

### 22 November 2026 — Guest Invitations & RSVP

**Status** — Implemented. Authenticated planner and live guest RSVP review pending.

Fetched the four Stitch planner and public invitation designs. Added RSVP summary
cards, a searchable and filterable guest list, preview and copy actions, and a
public itinerary that shows only the chosen active events. One response applies
to the whole group invitation and can be changed through the same link.
Confirmed attendance and planned capacity are tracked separately.

**Verification** — Formatting, lint, type checking, all 374 tests, and the
webpack production build passed. Production smoke checks verified planner
sign-in, private API authorization, unavailable links, public cache and
referrer headers, and cross-origin RSVP rejection.

**Remaining work** — Live browser and database review. Automated guest delivery,
reminders, deadlines, and per-event RSVPs remain later increments.

### 22 November 2026 — Manual invitation and RSVP verification

**Status** — The planner preview and signed-out RSVP flow passed in Chrome on
localhost:3000 against the configured application database.

**Verification** — Created a synthetic guest group with capacity four and
assigned one of three active events. The organizer showed one pending group
and planned capacity four. Copy Link reported success, and the copied link
opened in an incognito window without signing in. The planner preview and the
guest page both showed only the assigned event, with times in IST.

The form rejected a missing response and a headcount of five. Attendance for
three saved and survived refresh. The organizer and wedding dashboard both
showed three confirmed guests while planned capacity stayed at four. Changing
the same response to declined showed one declined group and zero confirmed
guests in the organizer, and zero confirmed on the dashboard. Combined name
search and declined status filtering returned the test group. A malformed
invitation link displayed the unavailable page.

**Remaining work** — Responsive phone review, live concurrency, and link
invalidation after event archival or guest deletion were not exercised. The
synthetic QA RSVP Family group remains saved with a declined response.

### 22 November 2026 — Invitation refresh fix and owner acceptance

**Status** — The owner accepted the current increment and authorized committing
and pushing it to dev. This includes Guest Management, Wedding Team invitations
and member management, wedding permission changes, and Guest Invitations & RSVP.

The guest invitation now refreshes wedding details and event cards when the tab
regains focus or an RSVP conflicts with an edit. It preserves the RSVP draft and
pauses submission while fetching the updated details.

**Verification** — Formatting, lint, type checking, all 374 tests, and the webpack
production build passed after the refresh fix. The earlier Chrome review verified
the core RSVP flow. The refresh fix still needs a live browser check with an
event changed in another tab.

**Remaining work** — Live Resend delivery to a recipient through a verified sender,
authenticated member role and removal checks, and the browser and concurrency
checks listed in the earlier milestones.

### 23 November 2026 — Private Vercel pilot

**Status** — The private pilot runs on the GoDaddy domain `marrymint.site` with
its own Atlas cluster. The owner verified account creation, sign-in and sign-out,
wedding setup, event display, and guest RSVP. The owner verified custom-domain
sign-in, delivery through the verified Resend sending subdomain, Manager
invitation acceptance, and the Manager's planning access and wedding permissions
in the UI.

**Remaining work** — The pilot's Atlas network access is temporary. Member
role-change and removal checks and the broader concurrency review remain open.

### 23 November 2026 — Password recovery

**Status** — The owner accepted this increment for `dev`. The desktop and mobile Stitch designs
informed the Forgot password and Reset password screens. The app uses the
existing Marry Mint branding and presents confirmation, mismatch, expired or used
link, and success states based on the actual flow.

The request endpoint rate limits email submissions and gives a generic response
before account lookup and Resend delivery. The reset link is hashed at rest,
single-use, and expires after 30 minutes. A successful password reset replaces
the password and revokes that account's existing sessions. Link checks and
reset submissions verify token usability before charging the shared quota.
Well-formed invalid and expired tokens use a separate quota.

**Verification** — Formatting, lint, type checking, all 394 unit tests, and a
webpack production build passed. The tests cover token expiry, replay, old
sessions, the client's handling of failed recovery requests, and quota isolation
for both reset endpoints. Local HTTP checks loaded the sign-in and both recovery
pages and rejected a malformed reset token.

**Remaining work** — Live password reset email delivery and end-to-end review
against the development database are pending.

### 23 November 2026 — Dashboard task and guest card layout

**Status** — The owner accepted the revised dashboard. Upcoming tasks and Guests
sit side by side when space allows and stack on narrower screens. Their action
links have distinct button styling and wrap with spacing. Confirmed guests has
its own metric tile.

**Verification** — The local dashboard was checked in Chrome at desktop and
narrow widths. The automated checks and webpack production build passed.

### 24 November 2026 — Paid expenses and dashboard total

**Status** — Implemented locally from the owner's four Stitch designs. Admins
and Managers can record paid expenses and advances in INR, optionally link an
event, filter the ledger, edit expenses, and delete them with confirmation.
Wedding-wide totals appear on the dashboard and the Expenses page. The ledger
also shows a category breakdown.

**Verification** — Formatting, lint, type checking, all 419 unit tests, and the
webpack production build passed. Local HTTP checks verified that the ledger and add page redirect
signed-out visitors, and that the list and summary APIs reject unauthenticated
requests.

**Remaining work** — Full browser review of the expense lifecycle and live
write and concurrency verification. The next milestone adds vendor linking.

### 24 November 2026 — My Vendors and expense linking

**Status** — Implemented locally from the owner's five Stitch screens. Admins
and Managers can add, edit, search, filter, and archive manual vendor records.
Vendors can store contact details, related events, and an optional agreed
price. Expenses can link to a vendor, and the ledger can filter by vendor.
Archived vendors remain visible on existing expenses. The directory and
vendor editor show paid amounts from linked expenses.

**Verification** — Formatting, lint, type checking, all 427 unit tests, and
the webpack production build passed. Local HTTP checks confirmed that vendor
pages redirect signed-out visitors to login and that the vendor APIs return
401 for unauthenticated requests.

**Remaining work** — Authenticated browser review and live database verification
of the vendor lifecycle, expense linking, and concurrent archival.

### 24 November 2026 — Chrome review of My Vendors and Expenses

**Status** — Vendor linking failed in the running local app. Selecting an
active vendor on expense creation and again on edit both saved the expense
without the link. The editor and ledger showed no linked vendor, the vendor
filter returned no matching expenses, and the vendor showed ₹0 paid to date.
The cause has yet to be confirmed on a freshly started server.

**Verification** — In signed-in Chrome on `localhost:3000`, a synthetic vendor
saved with two existing events and a ₹1,500.25 agreed price. The name edit,
combined search/category/event filters, and empty search result worked. The
vendor form rejected missing required fields, invalid email and website input,
and prices with more than two decimal places. Expenses rejected missing
required fields, zero, and amounts with more than two decimal places. The
synthetic expense saved at ₹123.45 and updated to ₹234.56. The ledger and
dashboard both showed ₹7,70,234.56 after the edit. Category, event, and inclusive
same-day date filters returned the matching row without changing the wedding
total. The vendor archive and expense delete dialogs opened and were dismissed.

**Remaining work** — Retest vendor linking after a fresh server start. Verify
archival, linked-expense retention after archival, confirmed expense deletion,
Manager access, and concurrent writes. Both synthetic records remain at the
owner's request.

### 24 November 2026 — Expenses and My Vendors accepted for `dev`

**Status** — The owner accepted the Expenses and My Vendors increment and
authorized its commit and push to `dev`.

**Verification** — The automated checks and Chrome results are recorded above.
Owner acceptance did not include a reported retest of the vendor-linking issue.

**Remaining work** — Recheck whether vendor links persist on expense creation
and editing after a fresh server start, and verify the other flows listed in
the Chrome review.

### 24 November 2026 — Manual WhatsApp RSVP reminders

**Status** — Implemented the Stitch desktop dialog and mobile sheet inside
Invitations & RSVP. Admins and Managers can prepare a reminder for a pending
guest group with an active invitation. The reminder defaults to English,
offers Hindi, and keeps both drafts editable. Copy and WhatsApp both include
the same private invitation link. Groups without a usable number can still
copy the message. Reminders leave the invitation's delivery and response
state as-is.

**Verification** — Formatting, lint, type checking, all 439 tests, and the
webpack production build passed. Local HTTP checks confirmed that the page
redirects signed-out visitors to login and reminder data requires a session.

**Remaining work** — Review the signed-in flow in a browser, including
clipboard fallback, mobile layout, and handoff to WhatsApp on a device.

### 24 November 2026 — Private Gallery and guest photo uploads

**Status** — Implemented the team gallery and mobile guest upload states
from the owner's Stitch designs. Admins and Managers can upload, filter by
event, view, download, and remove photos. They can open and close guest
uploads and copy the stable private link when enabled. Guests can select
photos, add an optional event, track progress, and retry failed uploads.
Published guest photos appear in the private team gallery. The guest link
provides upload access only.

**Verification** — Formatting, lint, type checking, all 445 tests, and the
webpack production build passed. Local HTTP checks confirmed the signed-out
team routes reject access, an invalid guest link shows the closed page,
and the public upload endpoint offers no photo-listing method.

### 24 November 2026 — Local R2 simulator for Gallery

**Status** — Gallery can use a loopback Wrangler simulator during local
development with no hosted credentials. Test photos are stored on the local
computer.

**Verification** — The local storage smoke test passed browser-style CORS
preflight, signed PUT, photo verification and copy, signed GET, and deletion
using a disposable sample image. Both development servers responded to local
HTTP checks. Formatting, lint, type checking, and all 446 tests passed. The
storage smoke test runs separately from MongoDB.

**Remaining work** — Verify team and guest uploads in the signed-in local
Gallery, including closure during an upload. Hosted production storage
remains a separate setup.

### 24 November 2026 — Gallery upload validation on development reload

**Status** — A browser retry reached MongoDB and failed during photo model
validation, before an upload URL was issued. The development server now
recompiles the Gallery photo model when its module reloads so it uses the
current schema.

**Verification** — A regression test reproduced rejection with the previous
cached schema and verified that the reloaded model accepts a current team
upload reservation. The local R2 storage smoke test passed again. The owner
subsequently reported that the local Gallery was working.

### 24 November 2026 — Gallery stale-tab fixes and release approval

**Status** — The owner accepted the current increment for `dev`. It includes
private Gallery uploads, local R2 support, manual WhatsApp RSVP reminders,
and removal of the Wedding Website link from workspace navigation. Gallery
settings and team upload reservations now compare the wedding ID shown in the
tab with the wedding resolved from the current session. A mismatch returns
HTTP 409 before a write or an upload URL can affect a replacement wedding.

**Verification** — The follow-up review cleared the Gallery settings finding.
Formatting, lint, type checking, all 453 tests, the webpack production build,
and the local R2 smoke test passed after the team upload fix. Regression tests
cover stale settings, stale team uploads under General memories, and requests
with matching wedding IDs.

**Remaining work** — Manually verify the two-tab browser scenarios, full guest
upload and closure behavior, and the WhatsApp handoff. Hosted production
storage still needs setup.

### 25 November 2026 — Google Drive Gallery and guest photo review

**Status** — Implemented the Stitch team moderation and mobile guest Gallery
designs. The creator manages Drive and guest access. Admins review photos,
and Admins and Managers can view and download the private team collection.
Guests can submit photos for review and see approved photos when viewing is
enabled. Guest downloads require their own setting.

**Verification** — Formatting, lint, type checking, all 458 tests, and the
webpack production build passed. Offline tests covered upload session creation,
credential encryption, and photo access checks. Local HTTP checks rejected
signed-out team media access, invalid guest links, and an unsolicited Drive
callback. No Google OAuth settings were present in the local environment.

**Remaining work** — Configure a Google OAuth web client and verify a live
creator connection, direct Drive upload, moderation, and guest viewing and
download in a browser. Existing R2 photos stay at their original storage location.

### 25 November 2026 — Wedding workspace Settings

**Status** — Implemented a protected Settings page in the workspace sidebar.
It displays saved wedding details, links Admins to the existing wedding edit
form, and gives Admins and Managers links to Wedding Team and Gallery. Each
destination continues to enforce its existing permissions.

**Verification** — Formatting, lint, type checking, all 460 tests, and the
webpack production build passed. Tests cover signed-out and no-wedding
redirects, saved details, and the Admin-only edit link. A signed-out local
request to Settings returned a redirect to login.

**Remaining work** — Review the layout and links in a signed-in browser.
Notifications and live Google Drive setup are separate increments.

### 25 November 2026 — Live Wedding and guest Watch Live

**Status** — Implemented the desktop and mobile Stitch layouts for the team
dashboard and account-free guest page. Admins and Managers can save, replace, or
remove one YouTube URL per wedding. Guest viewing starts off and can be enabled
or paused. When enabled, the dashboard exposes the stable guest link for copying
or manual WhatsApp sharing. The guest page shows the YouTube player and a fallback
link when viewing is available.

**Verification** — Formatting, lint, type checking, all 472 tests, and the
webpack production build passed. Local HTTP checks confirmed the signed-out
dashboard redirect, API rejection, and the unavailable guest screen with no
player and no-store/noindex headers.

The owner reproduced a Replace link submission bug in Chrome. The fix was
verified in headless Chrome with a mocked endpoint. Mouse and keyboard
activation opened the field without sending a request, and saving the edited
URL sent one update.

**Remaining work** — Verify the signed-in save, playback, sharing, pause, and
removal flows with a real embeddable YouTube livestream in a browser.

### 25 November 2026 — Chrome review of Live Wedding and Settings

**Status** — Link replacement failed in the local Live Wedding page.
Activating Replace link by mouse or keyboard briefly entered edit mode and
then re-saved the existing URL. The field became read-only again before a
new URL could be entered.

**Verification** — In signed-in Chrome on `localhost:3000`, Live Wedding
rejected a non-YouTube URL and saved a `youtu.be` URL as a canonical watch
URL that persisted after reload. The team preview loaded the YouTube embed.
YouTube reported that the selected recording was unavailable, and the page
offered a direct fallback link. Guest viewing remained off. An invalid guest
URL showed the unavailable message without a player. The Remove livestream
confirmation dialog opened. As an Admin, Settings showed the saved wedding
details and its three links opened the wedding editor, Wedding Team, and
Gallery. Gallery reported that Google Drive was unconfigured.

**Remaining work** — Verify playback with an active embeddable stream,
successful link replacement, confirmed removal, and guest viewing, sharing,
and pausing. Manager Settings and the live Drive workflow remain unverified.

### 25 November 2026 — Live Wedding replacement regression retest

**Status** — The Replace link fix passed in signed-in Chrome on
`localhost:3000`. Clicking the button or activating it with Enter or Space
opened the editable URL field and kept Save link disabled until it changed.

**Verification** — An invalid replacement showed a validation message, and
Cancel discarded an unsaved edit. Saving a valid replacement updated the
preview and the canonical URL persisted after reload. A second replacement
using the keyboard restored the original test URL, which also persisted after
reload. Guest viewing stayed off. All 13 focused livestream tests passed.

**Remaining work** — Playback and the guest viewing, sharing, and pause
flows remain outside this retest.

### 26 November 2026 — Notifications and Needs attention

**Status** — Adapted the Admin, Manager, and all-caught-up Stitch designs into
the responsive Notifications page. It reads overdue incomplete tasks in due
date order and counts ready guest uploads awaiting review for Admins. Actions
open the existing task editor and pending Gallery review view.

**Verification** — Formatting, lint, type checking, all 476 tests, and the
webpack production build passed. Tests cover the wedding-date cutoff, query
scoping, and Admin-only photo counts. A signed-out localhost request
redirected to login.

**Remaining work** — Verify the signed-in desktop and mobile flows with live
wedding data.

### 26 November 2026 — Wedding dashboard redesign

**Status** — Applied the desktop and mobile Stitch redesigns. The dashboard
includes a patterned welcome panel, prominent countdown, featured next
celebration, compact wedding details, and task, guest, and paid expense cards.
It uses existing data and navigation. Admin and creator permissions continue
to control the edit and delete actions.

**Verification** — Formatting, lint, type checking, all 477 tests, and the
webpack production build passed. An isolated Chrome check used sample data
at 320 px and 1120 px and confirmed card order and no horizontal overflow.

**Remaining work** — Review the signed-in desktop and mobile layout with the
owner's wedding data.

### 26 November 2026 — Workspace and Gallery refinements approved for dev

**Status** — The owner approved committing and pushing the current increment.
It includes the dashboard redesign, Settings, Live Wedding and the guest watch
page, Notifications, and creator Drive and guest photo review.

Moved Notifications beside Home, placed Live Wedding directly below Gallery,
and removed the sidebar wedding summary. The dashboard uses one cream palette
for upcoming celebrations and shows the logo panel above the wedding quote.
Edit and Delete wedding use matching compact controls with their existing
permissions. The creator's Gallery card groups the review filters with the
Drive connection control and displays a disabled Connect button during setup.

**Verification** — The latest full checks passed formatting, lint, type
checking, 481 tests, and the webpack production build. The focused workspace
shell test and repository lint were rerun after review.

**Remaining work** — Configure the Google OAuth client ID and secret and verify
the live Drive flow. Confirm signed-in Notifications behavior with both roles
and verify guest playback against an embeddable YouTube livestream.

### 26 November 2026 — Workspace release on Vercel

**Status** — The Vercel project shows commit `666fd9a` as the ready production
deployment for `marrymint.site`.

**Verification** — Vercel listed the custom domain on the production deployment.
Signed-out HTTP requests to Health, Notifications, and Watch Live redirected
to Vercel, consistent with the pilot's deployment protection.

Signed-in Chrome checks loaded the dashboard with saved wedding data, Settings
with the Admin edit link, and Notifications with its all-caught-up state.
Live Wedding showed no stream configured and guest viewing disabled. With
Vercel access, an invalid Watch Live URL displayed the unavailable message.

**Remaining work** — Verify production guest playback with a configured,
embeddable YouTube stream. The pilot's Vercel sign-in gate still applies to
guest URLs.

### 26 November 2026 — Local Google Drive connection

**Status** — The owner reported that the local Google Drive connection worked
after configuring the OAuth web client. The earlier Google sign-in attempt
returned `403 access_denied` while the consent screen was in Testing.

**Verification** — The local app loaded the OAuth configuration and opened
Google's account chooser. The owner confirmed the connection after retrying
with the test-user configuration and reported that a sample photo uploaded
through the local Gallery appeared in the private wedding folder in Drive.
The owner subsequently reported that the local guest upload, Admin approval,
and guest viewing check worked.

**Remaining work** — Configure production Drive and repeat the upload and
approval check on `marrymint.site`.

### 27 November 2026 — Terms & Conditions and Privacy Policy

**Status** — Implemented responsive legal pages based on the desktop and mobile
Stitch screens. Both documents are linked from the homepage footer, signup,
the shared auth footer, and the workspace Settings Legal card. The documents
describe guest data, RSVP responses, Google Drive and R2 storage, and existing
removal behavior. After the owner approved the copy, the draft label and draft-only
noindex metadata were removed. The pages are accessible without sign-in.

**Verification** — Formatting, lint, type checking, all 481 tests, and the
webpack production build passed. Local production HTTP checks returned 200 for
both legal pages, verified their contents links and the homepage and signup
links, and confirmed that signed-out Settings still redirects to login.

**Remaining work** — Decide on retention and account deletion procedures.
Desktop and mobile browser verification by Codex remains pending.

### 27 November 2026 — Homepage contact and social links

**Status** — Added the official email address, Instagram profile, and a WhatsApp
share link to the public homepage footer, each with a matching icon. The WhatsApp
message always contains the public Marry Mint homepage URL. The owner approved
the footer and icons for commit and push.

**Verification** — Formatting, lint, type checking, all 482 tests, and the
webpack production build passed. A local production HTTP check verified that
all three icons and link destinations render, including the prefilled WhatsApp
message. External app handoff was not exercised.

### 22 December 2026 — Fresh Amazon S3 gallery

**Status** — Local changes on dev. The empty Mumbai development bucket has
public access blocked, ACLs disabled, SSE-S3, versioning off and no lifecycle
rules. AWS confirmed localhost:3000-only PUT CORS and one inline object policy
for the development IAM user without console login.

**Scope** — `src/server/storage/s3.ts` and `src/modules/gallery` use S3 only.
Removed Drive routes and the R2 simulator. Fresh `s3_photos` metadata keeps
legacy data untouched. The transactional 1 GB quota includes active reservations.
Published photos stay until manual deletion.

**Verification** — npm run check passed formatting, lint, type checking and
480 tests, including the exact quota boundary and rejection one byte over.
The webpack production build passed after retrying with filesystem permission.
S3 signing used offline test credentials. No real photos were uploaded.

**Remaining** — Owner to configure credentials locally. Verify signed browser
uploads, guest review, download and deletion with development fixtures.
Abandoned staging objects may need manual cleanup. No live database exercise,
production bucket, legacy cleanup, or deployment in this increment.

### 22 December 2026 — Local S3 integration verified

**Status** — Verified a team upload in Chrome at `http://localhost:3000`.
The synthetic 200-byte PNG remains in General memories at the owner's request.

**Verification** — Found one matching READY record in `marry_mint_dev.s3_photos`
with pending moderation. A signed S3 attachment GET returned the original
bytes with image/png and AES256 encryption. Unsigned GET returned 403.
PUT preflight succeeded for localhost:3000 and returned 403 for 127.0.0.1:3000.

**Remaining** — Guest flows, manual deletion, staging cleanup, live quota
boundaries and production storage were outside this check.

### 22 December 2026 — Documentation and delivery workflow

**Scope** — Reorganized the guides and design references, separated current
contracts from baseline proposals and added the five-stage workflow on dev.
The owner agreed to the process and requested no commit or push.

**Review and fixes** — Corrected the retired Drive setup guidance, distinguished
deferred task assignment from current task fields and checked Admin-only
pending invitation access against the team service. Moved the December S3
entries into the milestone history.

**Verification** — Followed the guide from setup to the tracker and workflow.
Checked local links and anchors, matched 40 route files and 62 methods against
the API table and verified all 13 collection names. Compared the four original
design bodies with the Git baseline and checked prior milestone headings.
Documentation checks only. No application or live provider tests in this pass.

**Remaining** — Owner acceptance of the revised documentation. The S3 code
review and remaining manual checks are separate work.

### 23 December 2026 — S3 gallery review and fixes

**Status** — Stage 3 complete locally on dev. The owner accepted the documentation
structure. Manual testing and delivery remain on hold.

**High severity**

- H1. Enabled `expire-gallery-staging` in the Mumbai development bucket.
  The two-day rule applies only to `staging/`. See `scripts/s3/staging-lifecycle.json`.
  Retain published photos until manual removal.
- H2. In `gallery.service.ts`, `quota.ts` and `upload-panel.tsx`, cancel failed
  uploads and stop reserving space after ten minutes. Recheck capacity under
  the wedding lock during the additional 24-hour confirmation window.
- H3. Persist DELETING before S3 removal. Hide the photo, keep its bytes
  charged and offer retry in `team-gallery.tsx` until DELETED is saved.

**Medium severity**

- M1. In `src/server/storage/s3.ts`, validate a bounded single-image decode
  with Sharp and condition the read and copy on the same ETag.
- M2 and M3. In `gallery.service.ts`, stream previews and downloads through
  access-checked routes with no-store. This removes signed preview expiry
  and rechecks team membership on each request.
- M4. Added the opt-in development S3 round trip in `s3.integration.ts`.
- M5. Expanded offline storage, service and UI coverage and added an isolated
  concurrent reservation check in `quota.integration.ts`.
- M6. Added a quota index in `model.ts` and execution statistics to the
  isolated check. Keep aggregation until measurements justify counters.

**Low severity**

- L1. Removed the obsolete Drive error mapping from gallery `http.ts`.
- L2 and L3. Added wedding-wide usage and filter-specific empty states in
  `team-gallery.tsx`.

**Verification** — `npm run check` passed formatting, lint, TypeScript and
501 tests across 76 files. `npm run build -- --webpack` passed. All 64 API
methods matched the route inventory. AWS showed the staging rule enabled.

**Remaining** — Actual lifecycle expiry, live S3 and database diagnostics,
quota query metrics and Stage 4 browser journeys remain unverified. Keep the
existing test PNG. No commit, push or deployment.

### 23 December 2026 — S3 gallery manual verification

**Environment** — Chrome Admin and guest pages on `http://localhost:3000`,
cookie-free HTTP requests, `marry_mint_dev` and the Mumbai development bucket.
No production changes. No commit or push.

**Baseline discrepancy** — Before Stage 4 uploads, the gallery showed zero
photos. The existing `mm-s3-check-8c47e2.png` row already had DELETED status
with a 22 December timestamp. S3 HEAD returned 403 for both keys, so object
existence is unknown. The row and keys were left untouched. A 200-byte local copy at
`.codex-preview/mm-s3-check-8c47e2.png` decoded successfully and remains intact.
It was not reuploaded.

**Passes**

- Signed-out dashboard redirected to login. Team listing, preview and
  download returned 401. Empty pending and approved filters were distinct.
- Team PNG and WebP uploaded, previewed and used 826 bytes. Invalid PNG
  failed on upload and retry. Both invalid reservations became CANCELLED.
- Copied the private link and uploaded a guest JPEG. Refresh showed three
  pending photos using 1.2 KB. The downloaded team WebP matched the fixture.
- Keep private moved the WebP to Rejected. General memories and review
  filters combined correctly. With viewing off, all three guest media and
  download pairs returned 404. Cancelling removal kept the PNG.
- Guest checks rejected zero and oversized files, unsupported MIME and an
  unknown event. Cancelled a fresh reservation and verified confirmation failed.

- Guest confirmation replay returned the same ID and kept one row. Changed
  byte count returned 404. An invalid guest link rendered the closed state.
- Signed-out settings, reservation, cancellation, confirmation, moderation
  and deletion requests all returned 401.
- After owner confirmation, removed only `mm4-team.png`. The UI returned to
  two photos. Database status was DELETED. Usage fell by 700 bytes to 539
  bytes, matching both remaining photos.

**State** — Guest uploads left on at owner request. Viewing and downloads remained
off by owner choice. The guest JPEG is pending and the WebP is rejected.

**Gaps** — No guest approval, enabled viewing, guest download or closing the active link.
Manager and membership removal, cross-wedding access, named events, pagination,
mobile, quota saturation and concurrency, interrupted removal and timed expiry
remain untested live. Owner acceptance outstanding. No Git delivery.

### 23 December 2026 — Gallery and documentation delivery

The owner accepted the Stage 4 results with the coverage gaps above and
authorized committing and pushing the S3 migration and documentation to
`dev`. The delivery includes the five-stage workflow and agent guidance.
The GitHub workflow runs checks and a build. The branch-specific Vercel
setting prevents automatic Git deployment from `dev` during the hold.
No production configuration, credentials or photo data are included.
Verify the remote commit and CI outcome separately after the push.

## Maintaining this file

Add or update a dated milestone whenever a major feature is delivered or its status
materially changes. Record delivered scope, actual verification results, and
remaining work. Keep the progress summary current and preserve previous milestone
history. Base completion claims on the checkout and verification performed.

Update the delivery tracker as each stage changes. Insert new dated entries
under Completed milestones before this maintenance section. Keep commit,
remote, CI and deployment evidence separate.
