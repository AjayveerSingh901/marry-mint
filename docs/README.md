# Marry Mint repository guide

Marry Mint helps families plan an Indian wedding together. Each account can
belong to one wedding at a time. The team uses a signed-in workspace.
Guests use private links without creating accounts.

## Start here

1. Read [AGENTS.md](../AGENTS.md) for working agreements and [the root README](../README.md) for setup.
2. Check [current features and verification gaps](PROJECT_STATUS.md#current-feature-inventory).
   The dated milestones record past work. “Working tree” describes the delivery
   at that time. Check Git for today's uncommitted changes.
3. Read [application architecture](APP_ARCHITECTURE.md) for implemented decisions
   and open questions. Compare relevant design sections with the current
   route, service, model and tests before changing behavior.

## Follow a user through the code

Start in [src/app](../src/app) for pages and HTTP handlers, then follow imports
into [domain modules](../src/modules). Shared infrastructure lives in
[src/server](../src/server).

| Journey                                   | Entry points                                               | Modules or content                          |
| ----------------------------------------- | ---------------------------------------------------------- | ------------------------------------------- |
| Public site                               | `/`, `/terms`, `/privacy`                                  | Homepage sample data and static legal pages |
| Account access                            | `/signup`, `/login`, `/forgot-password`, `/reset-password` | `auth`                                      |
| Wedding setup and dashboard               | `/app`, `/app/wedding/new`, `/app/wedding/edit`            | `weddings`                                  |
| Planning                                  | `/app/events`, `/app/tasks`                                | `events`, `tasks`                           |
| Family invitation and RSVP                | `/app/guests`, `/app/invitations-rsvp`, `/invite/[token]`  | `guests`                                    |
| Team invitation and matching-account join | `/app/wedding-team`, `/join/[token]`                       | `team`, `auth`                              |
| Vendors and payments                      | `/app/vendors`, `/app/expenses`                            | `vendors`, `expenses`                       |
| Photo sharing                             | `/app/gallery`, `/gallery/[token]`                         | `gallery`                                   |
| YouTube streaming                         | `/app/live-wedding`, `/live/[token]`                       | `livestream`                                |
| Outstanding work and settings             | `/app/notifications`, `/app/settings`                      | `notifications`, `weddings`                 |

## Decisions that are easy to miss

- Resolve the wedding from the session and current membership. An expected
  wedding ID guards against stale tabs. It never grants access.
- Admins can edit wedding details and manage the team. Only the creator Admin
  can archive the wedding, connect its Google Drive and manage guest gallery
  access. Admins can review photos. Managers cannot change those settings.
- A guest group sees only its invited events and submits one reply for the
  whole invitation. WhatsApp reminders require the organiser to send them.
  Team invitation emails are a separate flow.
- An agreed vendor price does not increase paid expenses. Store money in
  integer paise. Keep event timestamps distinct from calendar-only deadlines.
- Each wedding creator authorizes their own Google Drive. Deployment
  credentials alone do not connect a wedding. Verify provider behavior
  separately from local tests and builds.

## Original design references

Use the [PRD](PRD.md) for product intent, [system design](SYSTEM_DESIGN.md)
for architecture, [database design](DATABASE_DESIGN.md) for proposed data
rules and [API design](API_DESIGN.md) for contracts. September implementation
notes predate this fresh build. Preserve explicit amendments within their
scope and flag unresolved disagreements before implementation.
