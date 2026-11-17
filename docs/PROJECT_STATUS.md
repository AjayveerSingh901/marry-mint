# marry-mint project status

Last updated on 17 November 2026.

## Progress summary

| Milestone                             | Status   | Completed        | Reference    |
| ------------------------------------- | -------- | ---------------- | ------------ |
| Project scaffold                      | Complete | 15 November 2026 | `3780c77`    |
| Public homepage UI                    | Complete | 16 November 2026 | `07cfd22`    |
| Database connection preparation       | Complete | 16 November 2026 | Working tree |
| Signup UI                             | Complete | 16 November 2026 | Working tree |
| Sign-in UI                            | Complete | 17 November 2026 | Working tree |
| Account creation and initial sessions | Complete | 17 November 2026 | Working tree |
| Login/logout and wedding setup entry  | Complete | 17 November 2026 | Working tree |

The application runs locally with a responsive public homepage and illustrative
wedding-planning content and a responsive signup UI at /signup. Start planning
opens signup, while Sign in opens the working /login page. Signup and login create
database sessions and open the protected wedding setup entry at /app. Sign out
invalidates the current session and opens /login.
Manual Chrome checks verified signup validation, account creation, duplicate-email
rejection, and session persistence across refresh on localhost.
Server-only Mongoose connection infrastructure is implemented. The live Atlas
connection, database-user authentication, ping, and connection reuse checks pass.
Password reset, wedding creation, and invitation acceptance are upcoming.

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

## Maintaining this file

Add or update a dated milestone whenever a major feature is delivered or its status
materially changes. Record delivered scope, actual verification results, and
remaining work. Keep the progress summary current and preserve previous milestone
history. Base completion claims on the checkout and verification performed.
