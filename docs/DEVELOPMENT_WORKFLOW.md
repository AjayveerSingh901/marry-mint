# Marry Mint development workflow

Use these five stages in order for each feature, fix or documentation change
on `dev`. Track each item separately in the [delivery tracker](PROJECT_STATUS.md#delivery-tracker).
A successful build is evidence for implementation. Owner acceptance and
release verification have their own entries.

## Before coding

Read [working agreements](../AGENTS.md), [current status](PROJECT_STATUS.md),
[application decisions](APP_ARCHITECTURE.md) and the relevant [design sections](README.md).
Check the branch, working tree, recent commits and affected source and tests.
Preserve unrelated work. Agree on the intended outcome, exclusions and
acceptance criteria. Discuss unresolved requirements before relying on them.
For discussion-only requests, stop before editing.

## 1. Implementation

- Implement the agreed scope and add tests for behavior, boundaries and failures.
- Run `npm run check` and, for changes affecting the application, `npm run build`.
  Record command results and any limitations. Keep default checks credential-free.
- For documentation-only work, check formatting, links, anchors and factual
  agreement with source. Preserve historical milestones and original requirements.

**Exit evidence** — Changed files, automated results, scope deviations and
the remaining verification plan.

## 2. Code review

Read the complete relevant diff, including new files, against the acceptance
criteria. Review tenant isolation, role checks, secrets, validation, concurrent
writes, rollback, user-visible errors, accessibility, responsive layouts,
performance and test coverage where applicable. For documentation, compare
claims with routes, models, tests, approved decisions and recorded evidence.

Record each finding with severity, file or section, impact, reproduction or
evidence, and proposed fix. Suggested severity examples include Critical for immediate serious harm such as
cross-wedding disclosure, High for broken core flows or data integrity,
Medium for narrower functional defects and Low for minor clarity issues.

**Exit evidence** — Findings ordered by severity, or an explicit statement
that no findings were identified, plus any unreviewed areas.

## 3. Fixes and recheck

Resolve findings, add regression coverage where appropriate and rerun affected
checks. Review the changed paths again. Document any remaining limitation and
agree with the owner before deferring it. If review found nothing to fix,
record “No fixes needed” and proceed.

**Exit evidence** — Each finding has a disposition and verification result.
A failed check or unresolved blocking defect returns to implementation or review.

## 4. Manual testing and acceptance

1. Confirm the intended environment and data target. Use `http://localhost:3000`
   for local browser tests. Run live database or provider exercises only when
   requested. Confirm the target before mutation and keep production out of tests.
2. Exercise the normal workflow, relevant roles, access denials, invalid inputs
   and stale states. Check desktop and mobile layouts where relevant.
3. Compare UI outcomes with persistence and provider results where authorized.
   Record expected and actual behavior, fixtures retained and untested paths.
   For documentation, follow the reading path and verify instructions and links.
4. Send defects back through fixes and review, then retest. Present results
   for owner acceptance. Keep the item pending until acceptance is explicit.

**Exit evidence** — Manual test report, known gaps and owner acceptance.
Earlier smoke tests can inform this report without completing the stage.

## 5. Commit and push

Proceed only after owner acceptance and authorization to commit and push.
Respect any hold. If the owner authorizes only one action, stop at that boundary.

1. Update affected documentation, the tracker, progress summary and dated milestone.
2. Confirm `dev`, the intended remote and the relevant final checks. Inspect
   tracked and untracked files for secrets, generated files and unrelated work.
3. Stage only the intended changes. Inspect `git diff --cached` and
   `git diff --cached --check`. Use a descriptive commit message.
4. Push to the approved GitHub branch. Compare `git rev-parse HEAD` with
   `git ls-remote origin refs/heads/dev`. Report the commit ID, remote result,
   remaining local changes and CI status if checked.

**Exit evidence** — Matching local and remote commit IDs. Record a local-only
commit or failed push accurately. Production deployment needs separate authorization.
Check deployment automation before pushing if a branch triggers a release.

## Handoff template

Copy this into the dated status entry when work pauses. Use “not run” or
“pending” for missing evidence.

- **Scope and branch** — Feature, acceptance criteria, affected files or commit.
- **Current stage** — Last completed stage and next action.
- **Review and fixes** — Findings, resolutions and remaining risks.
- **Checks** — Commands, environment, expected and observed results.
- **Acceptance** — Owner decision, date and any hold.
- **Delivery** — Local commit, remote verification, CI and deployment recorded separately.
