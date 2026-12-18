# Research: Question Content System

**Feature**: `001-content-system` | **Date**: 2026-12-18

Each entry: Decision, Rationale, Alternatives considered. Versions were checked against the npm
registry on 2026-12-18.

## R1. Source of the skills catalog

- **Decision**: Build `content/catalog/skills.json` from the Microsoft Learn AZ-305 study guide,
  "Skills measured as of April 17, 2026" (page last updated 2026-11-30). Three levels:
  domain (4) → skill group (the bold headings, 12) → skill (the bullet items, 49). A question's
  `skill` field references a **skill** (bullet level) by stable id; the title is kept verbatim.
- **Rationale**: the bullet level matches the plan's example ("Recommend a compute solution") and
  is fine-grained enough for the weak-spot ranking in Feature 8. Stable ids protect stored progress
  if Microsoft rewords a bullet.
- **Alternatives**: free-text `skill` as in plan §8 (rejected: typos split statistics; FR-005
  requires a catalog); group level only (rejected: too coarse for "study this next").

Domain mapping and weights (verbatim from the guide):

| Domain id | Exam title | Weight |
|---|---|---|
| `identity` | Design identity, governance, and monitoring solutions | 25–30% |
| `data` | Design data storage solutions | 20–25% |
| `bcdr` | Design business continuity solutions | 15–20% |
| `infra` | Design infrastructure solutions | 30–35% |

## R2. Stack and versions

- **Decision**: Node 24 LTS (pinned in `.nvmrc`), Vite 8, React 19, TypeScript **6.0.x**
  (strict), Tailwind CSS 4 via `@tailwindcss/vite`, Zod 4, Vitest 5, ESLint 10 with
  `typescript-eslint` 8.
- **Rationale**: matches plan §7 and Constitution Principle V. TypeScript is pinned to 6.0 because
  `typescript-eslint` 8.76 supports only `typescript >=4.8.4 <6.1.0`; TypeScript 7 would break the
  lint gate. Vitest 5 requires Node 22.12+ or 24, so Node 24 it is.
- **Alternatives**: TypeScript 7 (rejected until typescript-eslint supports it; revisit in a
  later feature); Tailwind 3 with PostCSS (rejected: v4's Vite plugin is simpler, no config file).

## R3. Running the CLI validator without a build step

- **Decision**: Write the CLI in TypeScript and run it with Node 24's built-in type stripping
  (`node scripts/validate-content.ts`). Code shared with the app uses only erasable TypeScript
  syntax and `.ts` import extensions, enforced with `erasableSyntaxOnly` and
  `allowImportingTsExtensions` in `tsconfig`.
- **Rationale**: no extra runtime dependency (`tsx`, `ts-node`) and no compile step in CI; the
  same source files are imported by Vite and by Node.
- **Alternatives**: `tsx` (rejected: an extra dependency for something Node already does);
  compiling with `tsc` to `dist/` first (rejected: slower and adds a build artefact).

## R4. One validation core for CLI, CI and app (FR-031)

- **Decision**: A pure function `validateBank(files, catalogs)` takes raw file entries
  `{ path, text }` and returns a report. It has no `fs`, React or DOM dependency.
  - The **CLI** reads files from disk and passes them in.
  - The **app** loads the same files at build time with
    `import.meta.glob('/content/questions/**/*.json', { query: '?raw', import: 'default', eager: true })`
    and passes them through the same function. If the report has errors, the app renders an error
    screen listing them instead of the question list.
  - `npm run build` runs the validator first, so an invalid bank never produces a deployable build.
- **Rationale**: one set of rules (FR-031), easy to unit-test (Constitution IV), and content is
  bundled into the app rather than fetched (Constitution "no remote content at runtime").
  Loading files as raw text lets the app report JSON parse errors the same way as the CLI.
- **Alternatives**: a custom Vite plugin that validates during bundling (rejected: more code, and
  the error screen plus the build gate already cover the edge case); importing JSON as modules
  (rejected: a syntax error would crash the bundler instead of producing a readable report).

## R5. Zod 4 schema approach

- **Decision**: `z.strictObject` for every object so unknown fields fail (edge case "Unknown
  fields"). Field-level rules in the schema; cross-field rules (answer shape, distractor-note
  coverage, id↔domain, id↔file name, evidence URLs ⊆ refs, catalog lookups) in a second pass that
  runs only on questions that parsed. TypeScript types come from `z.infer`.
- **Rationale**: keeps error messages specific (one issue per rule) and lets the report list every
  problem in one run (FR-017).
- **Alternatives**: one big `superRefine` (rejected: harder to read and test); JSON Schema + Ajv
  (rejected: the constitution names Zod).

## R6. Duplicate-content normalisation (FR-016)

- **Decision**: key = lowercase(scenario + " " + question), Unicode-normalised (NFKC), every run of
  non-letter/non-digit characters replaced by a single space, trimmed. Two questions with the same
  key are duplicates.
- **Rationale**: matches the spec ("ignoring case, whitespace and punctuation") and is
  deterministic and fast.
- **Alternatives**: fuzzy similarity (out of scope per spec assumptions).

## R7. Offline after first load (FR-030, Constitution III)

- **Decision**: Add `vite-plugin-pwa` 2.x (`generateSW`, `registerType: 'autoUpdate'`) to precache
  the built app shell and assets. Content is already inside the JS bundle (R4), so precaching the
  bundle makes the whole bank available offline.
- **Rationale**: without a service worker, reloading the page offline fails even though the content
  is bundled. The plugin is the standard Vite way and needs only a few lines of config. It works
  on the Azure Static Web Apps free tier.
- **Alternatives**: hand-written service worker (rejected: cache versioning is easy to get wrong);
  no service worker, offline only while the tab stays open (rejected: does not meet FR-030).
- **Note**: service workers are off in `vite dev`; the offline check uses `npm run build &&
  npm run preview` (see quickstart).

## R8. Learn reference and evidence rules (FR-011, FR-013)

- **Decision**:
  - A reference is valid if it parses as a URL with protocol `https:` and host exactly
    `learn.microsoft.com`. Locale segments (`/en-us/`) are allowed. Query and fragment are allowed.
  - Evidence is `{ url, quote }`. `url` must equal one of the question's `refs` after removing the
    fragment, a locale segment and a trailing slash. `quote` is 20–400 characters.
  - `verified: true` requires `verifiedAt` (ISO date `YYYY-MM-DD`, no later than tomorrow's UTC date, to allow for the author's UTC+7 time zone) and at least
    one evidence entry. `verified: false` forbids `verifiedAt`.
- **Rationale**: short quotes keep a reviewable audit trail (the clarified verification process)
  without copying Learn content wholesale. URL normalisation avoids false errors when the evidence
  link has an anchor or a locale.
- **Alternatives**: storing page snapshots (rejected: size and copyright); no evidence (rejected
  by clarification Q2).

## R9. Verification workflow for the seed questions (FR-026, FR-026a)

- **Decision**: during implementation, Claude writes each seed question with `verified: false`,
  fetches each Learn page in its `refs`, checks the answer and every distractor note, fixes or
  replaces anything the page does not support, and records evidence quotes. A review table
  (`specs/001-content-system/seed-review.md`) lists each question, its answer and its quotes. The
  user approves rows; only then are `verified: true` and `verifiedAt` set.
- **Rationale**: implements clarification Q2 exactly and makes the review a single page.
- **Alternatives**: none beyond those rejected in the clarification.

## R10. CI

- **Decision**: GitHub Actions workflow `.github/workflows/ci.yml` on `push` and `pull_request`:
  `npm ci` → `typecheck` → `lint` → `validate:content` → `test` → `build`, on Node 24. The remote
  is `github.com/Shawn-MAI/az305-study-kit`. Making the check *required* for merges to `main` is a
  branch-protection setting the user turns on in GitHub (documented in quickstart).
- **Rationale**: free tier; satisfies FR-022 and the constitution's merge gates.
- **Alternatives**: none considered; GitHub is the existing host.

## R11. Testing scope

- **Decision**: Vitest unit tests for the validation core (every edge case in the spec has a fixture)
  and for the CLI's exit codes and output, by calling its exported `main(argv)` with fixture
  directories. No component-test library in this feature; the read-only page is checked by the
  manual demo gate (400px, offline).
- **Rationale**: the validator is the logic that protects all later features. The page has no
  logic beyond show/hide.
- **Alternatives**: React Testing Library + jsdom (deferred to Feature 2, where the page gains
  answer and scoring behaviour).
