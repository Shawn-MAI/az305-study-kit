# AZ-305 Study Kit Constitution

## Core Principles

### I. One Feature, One Branch, Always Demoable

- Every feature MUST start with `/speckit.specify`, which creates (or is accompanied by) a
  dedicated git branch named `NNN-short-name`. No feature work happens on `main`.
- Each branch carries exactly one feature from the build order in `docs/plan.md` §9.2. A feature
  too large to finish and demo in a few sessions MUST be split before planning.
- At merge, the feature MUST be runnable (`npm run dev` starts cleanly) and demoable: a user can
  open the app and exercise the new capability end to end, with no stubs behind visible UI.

Rationale: small, self-contained slices keep the study loop usable at every step and make each
spec, plan and task list reviewable on its own.

### II. Verified, Schema-Validated Content (NON-NEGOTIABLE)

- All content (questions, connection rules, board challenges, flashcard seeds) MUST live as JSON
  in the repo and MUST validate against its Zod schema. CI MUST fail on any invalid or
  duplicate-id item.
- Every item MUST include a non-empty explanation and at least one Microsoft Learn reference
  (`https://learn.microsoft.com/...`). Questions MUST also explain each wrong option.
- Every item MUST carry a `verified` flag. Items with `verified: false` MAY appear in practice
  but MUST be excluded from mock exams and challenge grading.
- AI-generated answers or connection verdicts MUST be labelled "AI opinion, unverified" and
  MUST NOT be stored as verified content.

Rationale: the app is only useful if what it teaches matches the current exam and current Azure
behaviour; wrong content is worse than missing content.

### III. Offline-First, Free-Tier, Small-Screen

- After first load, every MVP feature MUST work with no network connection. Progress, attempts,
  flashcards and diagrams persist in localStorage. Network calls are only allowed for optional
  extras (Microsoft Learn links, the later AI fallback) and MUST degrade gracefully when offline.
- Hosting, CI and any service used MUST run on a free tier (Azure Static Web Apps free tier,
  GitHub Actions free minutes). A paid dependency requires a constitution amendment.
- Every screen MUST be usable at 400px viewport width with no horizontal page scroll. The board
  MAY pan and zoom inside its canvas, but its palette and panels MUST stay reachable at 400px.

Rationale: study happens on a phone, on a train, with no budget; the app must fit that.

### IV. Tested Core Logic

- Unit tests (Vitest) are REQUIRED for: answer scoring and exam-weighted ranking, the SM-2
  scheduler, and the board validation engine (edge and diagram rules). Changes to these modules
  MUST add or update tests in the same branch.
- These modules MUST be pure TypeScript with no React or DOM dependency, so they are testable
  in isolation.
- CI MUST run type-checking, the content validator and the unit tests; all MUST pass before merge.

Rationale: scoring, scheduling and validation decide what the learner studies next; silent bugs
there corrupt the whole study loop.

### V. Fixed Stack, Minimal Dependencies

- The stack is Vite + React + TypeScript (strict mode) + Tailwind CSS, React Flow
  (`@xyflow/react`) for the board, and Zod for schemas. Visuals use D3 or plain SVG with
  Framer Motion.
- Adding any other runtime dependency MUST be justified in the feature's `plan.md` (what it
  replaces, its size, why plain code will not do).
- No backend in the MVP. Introducing one (sync, API proxy) requires a constitution amendment.

Rationale: a small, known stack keeps the project buildable by one person and keeps the bundle
small enough for offline use.

## Technology & Content Constraints

- Content files live under a single content directory and are loaded at build time; the app
  MUST NOT fetch content from a remote source at runtime.
- Content ids are stable and human-readable (e.g. `infra-compute-012`); changing an id is a
  breaking change for stored progress and MUST include a localStorage migration.
- Azure Architecture Icons MAY be bundled only after their usage terms are checked and recorded
  in the repo.
- Exam scope follows the Microsoft Learn AZ-305 study guide (skills measured as of
  2026-04-17). When the outline changes, domain weights in code and content MUST be updated
  together.

## Development Workflow & Quality Gates

1. `/speckit.specify` → feature branch + `spec.md`.
2. `/speckit.clarify` when the spec has open questions; `/speckit.plan` MUST include a
   Constitution Check against Principles I–V.
3. `/speckit.tasks` → `/speckit.implement`.
4. Before merge, all gates MUST pass: type-check, lint, content validation, unit tests, a
   successful production build, a manual demo at 400px width, and an offline check of the new
   feature.
5. Merge to `main` only from the feature branch; `main` MUST always build and run.

## Governance

- This constitution overrides other practices and guidance in the repo. `docs/plan.md` describes
  what to build; this document describes the rules every build follows. Where they conflict,
  amend one of them explicitly rather than ignoring either.
- Amendments are made via `/speckit.constitution`, recorded with a Sync Impact Report, and
  committed on their own.
- Versioning follows semantic versioning: MAJOR for removing or redefining a principle, MINOR
  for adding a principle or materially expanding guidance, PATCH for wording and clarifications.
- Every `plan.md` Constitution Check and every pre-merge review MUST confirm compliance. Any
  deviation MUST be recorded with its justification in the plan's Complexity Tracking table.

**Version**: 1.0.0 | **Ratified**: 2026-12-18 | **Last Amended**: 2026-12-18
