# marry-mint

A shared wedding workspace for couples and their families, with invitation and
photo-sharing experiences for guests who do not need accounts.

This repository is a fresh build. The initial scaffold contains a responsive
welcome page, a liveness endpoint, server configuration, API response helpers,
and automated development checks. Authentication and wedding features are next.

## Requirements

- Node.js 22.20.0 or a newer Node.js 22 release (.nvmrc records the baseline).
- npm (the scaffold was created using npm 10.9.3).

## Run locally

From the repository root:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No environment file, database, or provider account is
required for this milestone.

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
prefix for secrets. Atlas configuration will be introduced with authentication.
R2, Resend, Google Places, and cron settings will arrive with their features.

## Commands

| Command              | Purpose                                      |
| -------------------- | -------------------------------------------- |
| npm run dev          | Start the Next.js development server         |
| npm run lint         | Run Biome code linting                       |
| npm run typecheck    | Generate Next.js types, then run TypeScript  |
| npm run format:check | Check formatting                             |
| npm run format       | Apply formatting to maintained project files |
| npm test             | Run unit tests once                          |
| npm run test:watch   | Run unit tests in watch mode                 |
| npm run check        | Run formatting, lint, types, and tests       |
| npm run build        | Build for production                         |
| npm run start        | Serve the production build                   |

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
src/server/http/      API response and error handling
docs/                 Product/design sources and application decisions
.github/workflows/    Automated checks
```

Add domain modules in src/modules/ as features arrive, and shared UI components
in src/components/ when needed. Provider integrations and database models are
intentionally scheduled with their first use.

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
