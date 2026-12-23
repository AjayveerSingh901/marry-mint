# marry-mint

A shared wedding workspace for couples and their families, with invitation and
photo-sharing experiences for guests who do not need accounts.

The application is built with Next.js App Router, TypeScript, Tailwind CSS,
MongoDB Atlas/Mongoose, and database-backed authentication. The public website
is [marrymint.site](https://marrymint.site).

## Start here

| Goal                              | Guide                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| Start the app                     | [Requirements](#requirements), [local setup](#run-locally) and [configuration](#configuration) |
| Find a feature or design decision | [Documentation map](docs/README.md#documentation-map)                                          |
| Resume work on `dev`              | [Delivery tracker](docs/PROJECT_STATUS.md#delivery-tracker) and [agent guidance](AGENTS.md)    |
| Check and deliver changes         | [Commands](#commands) and [development workflow](docs/DEVELOPMENT_WORKFLOW.md)                 |

Use the [feature inventory](docs/PROJECT_STATUS.md#current-feature-inventory)
to distinguish implemented flows, pending verification and planned features.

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
and index auto-creation are disabled. Domain initializers prepare the required
collections and indexes.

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

### Email

Resend sends team invitation and password-reset email. Configure
`RESEND_API_KEY` and `RESEND_FROM_EMAIL` for these flows. Use a verified sender
and the correct application origin. Guest invitation and reminder sharing
currently uses private links and manual WhatsApp handoff.

### Private gallery storage

Set `S3_BUCKET_NAME=marry-mint-gallery-dev-8c47e2` and `S3_REGION=ap-south-1`
in the ignored `.env.local`. Set server-only `S3_ACCESS_KEY_ID` and
`S3_SECRET_ACCESS_KEY`, plus `S3_SESSION_TOKEN` for temporary credentials.
Restart development and open `http://localhost:3000/app/gallery`. The dev
bucket allows CORS PUT with Content-Type from that origin only. Keep public
access blocked and ACLs disabled. The [two-day staging lifecycle rule](scripts/s3/staging-lifecycle.json)
expires temporary objects under `staging/` only. Never expire `weddings/`. Use a separate production
bucket and credentials. Grant only s3:GetObject, s3:PutObject and s3:DeleteObject
on the bucket's `staging/*` and `weddings/*` objects.

Each wedding has 1 GB (1,000,000,000 bytes) including unexpired reservations
for up to ten minutes and photos pending removal. Late confirmations can
retry for 24 more hours subject to available space. Confirmed photos have no expiry.

Two opt-in checks write temporary fixtures and attempt cleanup. Run only
against confirmed test targets. `npm run s3:check` exercises localhost CORS,
upload, copy, read and delete on the Mumbai development bucket.
`npm run gallery:check` uses `MONGODB_TEST_URI` and
`MONGODB_TEST_DB_NAME=marry_mint_test` on a transaction-capable MongoDB
instance to test concurrent reservations and report query execution stats.

The fresh gallery uses `s3_photos`. Legacy records and objects stay untouched.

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

## Development and delivery

Work on `dev`. Follow [implementation, review, fixes, manual testing and delivery](docs/DEVELOPMENT_WORKFLOW.md)
in order. Record results in the [tracker](docs/PROJECT_STATUS.md#delivery-tracker).
Obtain owner acceptance and authorization before committing or pushing.
Production deployment requires separate approval.

## Structure

```text
src/app/              Pages, layouts, global styles, and REST route handlers
src/server/config/    Validated application configuration
src/server/db/        Server-only MongoDB connection and connection checks
src/server/http/      API response and error handling
src/modules/          Application domain components, contracts and server logic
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
- For gallery uploads, free port 3000 and use `http://localhost:3000`.
  Other ports and loopback IP addresses are outside the development CORS rule.
- If configuration is rejected, check NEXT_PUBLIC_APP_URL and restart the server.
  Error messages identify the setting without echoing its value.
- After dependency changes, use npm install and commit the updated lockfile.
  For a fresh checkout or CI, use npm ci.
- If TypeScript reports missing generated Next.js types, run npm run typecheck.
