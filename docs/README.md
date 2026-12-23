# Marry Mint repository guide

Marry Mint helps families plan an Indian wedding together. Each account can
belong to one wedding at a time. The team uses a signed-in workspace.
Guests use private links without creating accounts.

## Start here

1. Read the [working agreements](../AGENTS.md) and [delivery tracker](PROJECT_STATUS.md#delivery-tracker).
   Check the current branch and existing changes before editing.
2. Read the [five-stage workflow](DEVELOPMENT_WORKFLOW.md). Use the
   [root README](../README.md) to install dependencies and configure local services.
3. Locate the feature below. Compare its requirements with the implementation,
   tests and recorded owner decisions. Check [where to resume](PROJECT_STATUS.md#where-to-resume).

## Documentation map

| Question                                         | Reference                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| What should the product do?                      | [PRD and feature scope](PRD.md#feature-scope)                      |
| Which systems handle a request?                  | [System design](SYSTEM_DESIGN.md#data-flows)                       |
| Where should a change live?                      | [Application architecture](APP_ARCHITECTURE.md#implementation-map) |
| Which records, relationships and indexes matter? | [Database design](DATABASE_DESIGN.md#implemented-collections)      |
| Which endpoints exist and who may use them?      | [API design](API_DESIGN.md#implemented-endpoints)                  |
| How do we review, test and deliver?              | [Development workflow](DEVELOPMENT_WORKFLOW.md)                    |
| What has been verified?                          | [Project status](PROJECT_STATUS.md#current-feature-inventory)      |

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
  can archive the wedding and manage guest gallery access. Admins can review photos. Managers cannot change those settings.
- A guest group sees only its invited events and submits one reply for the
  whole invitation. WhatsApp reminders require the organiser to send them.
  Team invitation emails are a separate flow.
- An agreed vendor price does not increase paid expenses. Store money in
  integer paise. Keep event timestamps distinct from calendar-only deadlines.
- The private S3 gallery has a shared 1 GB quota per wedding. Keep published
  photos until manual deletion. See [gallery setup](../README.md#private-gallery-storage)
  and the [photo lifecycle](DATABASE_DESIGN.md#photo-lifecycle).

## Reading the original designs

The PRD, system, database and API documents start with current scope or
implementation. Expand the original design baseline at the end of each for
numbered requirements, examples and amendments. Preserve applicable requirements
and explicit exceptions. Record unresolved differences in the
[decision register](APP_ARCHITECTURE.md#source-documents-and-unresolved-decisions).
Historical delivery claims require independent verification.

Prettier excludes those four design files. Check their tables, links and
source references explicitly when changing them.
