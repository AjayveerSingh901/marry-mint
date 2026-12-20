# marry-mint

A shared wedding workspace for couples and their families, with invitation and
photo-sharing experiences for guests who do not need accounts.

The application is built with Next.js App Router, TypeScript, Tailwind CSS,
MongoDB Atlas/Mongoose, and database-backed authentication. The public website
is [marrymint.site](https://marrymint.site).

Implemented features include:

- Registration, login/logout, password recovery, and wedding onboarding.
- Protected wedding dashboard, Events, Tasks, Guests, Invitations & RSVP,
  Wedding Team, Expenses, and My Vendors.
- Private Gallery with R2 or creator-owned Google Drive storage, guest photo
  uploads, and Admin review.
- Standalone guest Watch Live page, Notifications, Settings, and public
  Terms and Privacy pages.

For current feature status, verification history, and remaining work, read
[PROJECT_STATUS.md](docs/PROJECT_STATUS.md). See
[APP_ARCHITECTURE.md](docs/APP_ARCHITECTURE.md) for design decisions and
[AGENTS.md](AGENTS.md) when starting work in a new AI coding session.

## Requirements

- Node.js 22.20.0 or a newer Node.js 22 release (.nvmrc records the baseline).
- npm (the scaffold was created using npm 10.9.3).

## Run locally

From the repository root:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Public pages and default checks run without credentials.
Registration requires the database and session settings below.

On this Windows machine, PowerShell may block the npm.ps1 launcher. Use the
equivalent npm.cmd commands:

```powershell
npm.cmd ci
npm.cmd run dev
```

This does not require changing the PowerShell execution policy.

## Configuration

The optional NEXT_PUBLIC_APP_URL setting defaults to http://localhost:3000. To
change it, copy .env.example to .env.local and set an HTTP(S) origin, such as
https://marry-mint.example. Do not include a path, credentials, query, or fragment.
Set the correct origin before building for a published environment.

.env.local is ignored by Git. NEXT_PUBLIC_ settings are public; never use that
prefix for secrets.

### Local Gallery storage

Set `R2_LOCAL_SIMULATOR=true` in `.env.local`. From the repository root, run
`npm.cmd run r2:dev` in one terminal and `npm.cmd run dev` in another. Open
`http://localhost:3000/app/gallery` and sign in with a development account.
To try the guest link, open it in a private window on the same computer.

Wrangler binds to `127.0.0.1:8787` and keeps photos in the ignored
`.wrangler/marry-mint-r2` directory. This setup uses a simulated bucket and
requires no Cloudflare account or payment details. Use sample photos with
the development database because it stores references to these local files.
With the simulator running, `npm.cmd run r2:check` tests storage without
accessing MongoDB.

### Google Drive for Gallery

Enable the Google Drive API in your Google Cloud project and create an OAuth
web application. Register the app origin followed by
`/api/gallery/drive/callback` as an authorized redirect URI. For local
development, use `http://localhost:3000/api/gallery/drive/callback`.
If the OAuth app is in testing mode, add the wedding creator's Google account
as a test user.

Set `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, and
`GOOGLE_DRIVE_ENCRYPTION_KEY` in the server environment. Use a separate
random 32-byte hex value for the encryption key and keep it private.
Restart the development server, sign in as the wedding creator, and use
**Connect Google Drive** in Gallery. Google OAuth apps in testing may require
the creator to reconnect when the test refresh token expires.

### Development database

Set MONGODB_URI to the completed Atlas connection string in .env.local. Include
the database username and URL-encoded password. Set MONGODB_DB_NAME explicitly;
the example uses marry_mint_dev. The database name setting selects the application
database independently of the URI's authentication database.
Restart the development server after changing database settings.

For the opt-in, read-only connection check, set MONGODB_TEST_URI and
MONGODB_TEST_DB_NAME in .env.local. Use a dedicated development/test connection
with a database user restricted to the non-production database. The allowed
database names are marry_mint_dev and marry_mint_test. The check rejects
NODE_ENV=production and never falls back to MONGODB_URI or MONGODB_DB_NAME.

Run the check:

```sh
npm run db:check
```

This command loads .env.local when present, validates the dedicated target before
opening a connection, uses the application connection helper with those settings,
pings MongoDB, checks that a database user is authenticated, and disconnects when
finished. It creates no collections or documents. A reachable anonymous local
MongoDB instance will fail the authentication check. Keep live database checks
separate from the credential-free default tests.

The server-only connection is opened lazily by connectDatabase() in
src/server/db/connection.ts. The homepage and /api/health continue to work without
database credentials. Initial connection failures allow a later request to retry.
Pool size is capped at 10, with a 10-second server-selection timeout. Collection
and index auto-creation are disabled; introduce models and index setup with the
features that use them.

### Account creation

Set SESSION_SECRET to 64 hexadecimal characters generated from 32 random bytes.
Keep the value private in .env.local. Changing it invalidates existing sessions.
Use NEXT_PUBLIC_APP_URL matching the browser's origin, including its port.

At /signup, registration creates a user and seven-day database session atomically,
sets an HttpOnly cookie, and opens /app. Passwords use Argon2id with
a 15-character minimum and a 128-character maximum, counted as Unicode code points.
Spaces and passphrases are supported. Email verification is outside V1 scope.
The first authentication database operation deliberately creates the users,
sessions, and auth_rate_limits collections and their required indexes. Atlas must
support transactions, and the database user needs collection/index privileges.

At /login, existing passwords are verified against the saved Argon2 hash. Sign out
deletes the current session and expires its cookie. Signed-out visitors to /app
return to /login; signed-in visitors to login/signup return to /app. The legacy
/account-created route also redirects to /app. Password recovery is implemented
with expiring, single-use reset links and revocation of existing sessions.

Normal app requests use MONGODB_URI and MONGODB_DB_NAME. Local manual review
uses the configured development database, historically marry_mint_dev. The
Vercel pilot uses a separately configured database. Wedding creation, editing,
archival, and acceptance of a matching-account team invitation are implemented.

Run the isolated registration checks with npm run auth:check. They require the
dedicated MONGODB_TEST_URI, MONGODB_TEST_DB_NAME=marry_mint_test, and SESSION_SECRET.
These checks create synthetic accounts, verify hashing, session expiry, concurrent
registration and transaction rollback, and remove their own accounts/sessions.
Required indexes remain in the test database and rate counters expire through TTL.
The separate npm run db:check remains read-only.

### Email and hosted photo storage

Resend sends team invitation and password-reset email. Configure
`RESEND_API_KEY` and `RESEND_FROM_EMAIL` for these flows. Use a verified sender
and the correct application origin. Guest invitation and reminder sharing
currently uses private links and manual WhatsApp handoff.

For hosted R2 uploads, configure `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
`R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`. Follow the private-bucket,
CORS, and staging lifecycle setup in the Gallery section of
[APP_ARCHITECTURE.md](docs/APP_ARCHITECTURE.md).
Google Places discovery and automated email jobs remain future features.

## Commands

| Command              | Purpose                                               |
| -------------------- | ----------------------------------------------------- |
| npm run dev          | Start the Next.js development server                  |
| npm run lint         | Run Biome code linting                                |
| npm run typecheck    | Generate Next.js types, then run TypeScript           |
| npm run format:check | Check formatting                                      |
| npm run format       | Apply formatting to maintained project files          |
| npm test             | Run unit tests once                                   |
| npm run test:watch   | Run unit tests in watch mode                          |
| npm run db:check     | Verify configured database access and authentication  |
| npm run auth:check   | Verify isolated registration and transaction behavior |
| npm run r2:dev       | Start the local Wrangler R2 simulator                 |
| npm run r2:check     | Verify local R2 storage operations                    |
| npm run check        | Run formatting, lint, types, and tests                |
| npm run build        | Build for production                                  |
| npm run start        | Serve the production build                            |

The four supplied design documents are excluded from automatic formatting to
preserve their contents. New code and documentation are checked normally.

To smoke-check a production build:

```sh
npm run check
npm run build
npm run start
```

Visit / and /api/health. The health endpoint returns:

```json
{ "data": { "status": "ok" } }
```

This is application liveness only; it does not check database or provider readiness.

GitHub Actions runs npm ci, npm run check, and npm run build for pushes and pull
requests. These checks need no secrets. The workflow will run after the repository
changes are committed and pushed to GitHub.

## Structure

```text
src/app/              Pages, layouts, global styles, and REST route handlers
src/server/config/    Validated application configuration
src/server/db/        Server-only MongoDB connection and connection checks
src/server/http/      API response and error handling
src/modules/         Application domain components, contracts and server logic
docs/                 Product/design sources and application decisions
.github/workflows/    Automated checks
```

Existing domain modules cover auth, weddings, events, tasks, guests, team,
expenses, vendors, gallery, livestream, and notifications. Shared components
live in src/components/. Add domain files and provider integrations when needed
by an approved feature.

Read [the application architecture](docs/APP_ARCHITECTURE.md) for decisions,
known document conflicts, and the implementation roadmap. See [AGENTS.md](AGENTS.md)
for coding-agent conventions.

## Troubleshooting

- If npm.ps1 is blocked in PowerShell, use npm.cmd.
- If port 3000 is busy, use npm run dev -- --port 3001. Set NEXT_PUBLIC_APP_URL
  to http://localhost:3001 if you configure an explicit origin.
- If configuration is rejected, check NEXT_PUBLIC_APP_URL and restart the server.
  Error messages identify the setting without echoing its value.
- After dependency changes, use npm install and commit the updated lockfile.
  For a fresh checkout or CI, use npm ci.
- If TypeScript reports missing generated Next.js types, run npm run typecheck.
