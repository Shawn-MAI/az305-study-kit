---

description: "Task list for the Question Content System feature"
---

# Tasks: Question Content System

**Input**: Design documents from `/specs/001-content-system/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included. Constitution Principle IV requires unit tests for the validation logic, and
plan.md lists the test files. Within each story, write the tests first and confirm they fail.

**Organization**: Tasks are grouped by user story so each one can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on unfinished tasks)
- **[Story]**: The user story the task belongs to (US1–US4)
- Paths are relative to the repo root (single package, see plan.md "Project Structure")

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the Vite + React + TypeScript app and its tooling (research.md R2, R3, R7)

- [X] T001 Create `package.json` (`"type": "module"`, `"private": true`, `engines.node >=24`) with the npm scripts listed in plan.md ("npm scripts"): `build` must run `npm run validate:content` before `vite build`, and `validate:content` / `bench:content` run `node scripts/validate-content.ts` / `node scripts/bench-content.ts`; add `.nvmrc` containing `24`
- [X] T002 Install dependencies at the versions in research.md R2 (`typescript@~6.0`, `vite@^8`, `react@^19`, `react-dom@^19`, `@vitejs/plugin-react`, `tailwindcss@^4`, `@tailwindcss/vite`, `zod@^4`, `vite-plugin-pwa@^2`, `workbox-window`; dev: `vitest@^5`, `eslint@^10`, `typescript-eslint`, `eslint-plugin-react-hooks`, `@types/react`, `@types/react-dom`, `@types/node`), producing `package-lock.json`
- [X] T003 [P] Create `tsconfig.json`: `strict`, `noEmit`, `erasableSyntaxOnly`, `allowImportingTsExtensions`, `verbatimModuleSyntax`, `module`/`moduleResolution` for bundler + Node, `jsx: react-jsx`, types `vite/client` and `node`; include `src`, `scripts`, `tests` (research.md R3)
- [X] T004 [P] Create `vite.config.ts` with `@vitejs/plugin-react`, `@tailwindcss/vite`, and `VitePWA({ registerType: 'autoUpdate', manifest: false, workbox: { globPatterns: ['**/*.{js,css,html}'] } })` (research.md R7), plus a Vitest `test` block (`environment: 'node'`, `include: ['tests/**/*.test.ts']`)
- [X] T005 [P] Create `eslint.config.js` (flat config: `typescript-eslint` recommended + `eslint-plugin-react-hooks`; ignore `dist`, `dev-dist`)
- [X] T006 [P] Create `index.html` (with `<meta name="viewport" content="width=device-width, initial-scale=1">`), `src/main.tsx`, a placeholder `src/App.tsx` and `src/index.css` (`@import "tailwindcss";`)
- [X] T007 [P] Create `.gitignore` (`node_modules`, `dist`, `dev-dist`, `coverage`, `*.local`)
- [X] T008 Check the setup defined in `package.json`, `tsconfig.json` and `vite.config.ts`: `npm run typecheck`, `npm run lint`, `npx vite build` and `npm run dev` all succeed with the placeholder app; `node --version` is 24.x

**Checkpoint**: an empty app builds and runs on Node 24

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schemas, issue types, helpers and the two catalogs that every story needs

**⚠️ CRITICAL**: no user story work can start until this phase is complete

- [ ] T009 [P] Create `src/content/schema.ts` with Zod 4 `z.strictObject` schemas and inferred types (research.md R5), field-level rules only (cross-field rules are in T021):
  - `data-model.md` Domain.id, Domain.title, Domain.weight, Domain.groups
  - `data-model.md` SkillGroup.id, SkillGroup.title, SkillGroup.skills
  - `data-model.md` Skill.id, Skill.title
  - `data-model.md` Service.id, Service.name, Service.category
  - `data-model.md` Option.id, Option.text
  - `data-model.md` Evidence.url, Evidence.quote
  - `data-model.md` Question.id (pattern only), Question.domain, Question.skill (string format only), Question.type (accept `single` and `multi`; recognise the 4 reserved values so T021 can raise `UNSUPPORTED_TYPE`), Question.scenario, Question.question, Question.options (count and unique ids), Question.answer (array of strings), Question.explanation, Question.distractorNotes (record of non-empty trimmed strings), Question.services (non-empty, unique), Question.refs (non-empty, unique, Learn URLs per research.md R8), Question.difficulty, Question.verified, Question.verifiedAt (`YYYY-MM-DD` format), Question.evidence
  - the skills catalog file shape (`source`, `outlineDate`, `domains`) and the services catalog file shape (`services`) from `contracts/content-files.md`
- [ ] T010 [P] Create `src/content/issues.ts` with the issue codes table, the `ValidationIssue`, `ValidationReport` and `Summary` types (`data-model.md` ValidationIssue.code, ValidationIssue.file, ValidationIssue.field, ValidationIssue.message, ValidationIssue.related), and a small `issue()` helper
- [ ] T011 [P] Create `src/content/normalize.ts`: `duplicateKey(scenario, question)` per research.md R6, and `isLearnUrl(url)` / `normalizeLearnUrl(url)` per research.md R8 (drop fragment, locale segment such as `/en-us/`, trailing slash)
- [ ] T012 [P] Write `tests/content/normalize.test.ts`: case, punctuation and whitespace variants give equal keys; Learn URL with and without locale, fragment or trailing slash normalise equally; `http:`, other hosts and `learn.microsoft.com.evil.com` are rejected
- [ ] T013 [P] Write `tests/content/schema.test.ts`: one passing question; each field rule from T009 fails with its field path; an unknown field (e.g. `explaination`) fails
- [ ] T014 Write `tests/content/catalogs.test.ts`: duplicate skill id, duplicate group id, skill id not starting with its domain, missing domain, duplicate service id and unknown category each produce a `CATALOG` issue; the real `content/catalog/*.json` pass with 4 domains, 12 groups and 49 skills
- [ ] T015 Create `src/content/catalogs.ts` with `validateCatalogs(skillsText, servicesText)` per `contracts/cli.md` "Module interface": parse JSON, apply the T009 catalog schemas, check id uniqueness and Skill.id domain prefix (`data-model.md` Skill.id, SkillGroup.id, Service.id), return `{ issues, catalogs }` with lookup maps (skill id → domain, service ids)
- [ ] T016 [P] Create `content/catalog/skills.json` with all 4 domains, 12 groups and 49 skills, titles copied word for word from the study guide (research.md R1; source URL and `outlineDate: "2026-04-17"`); ids follow `data-model.md` SkillGroup.id and Skill.id (e.g. `infra-compute`, `infra-compute-containers`)
- [ ] T017 [P] Create `content/catalog/services.json` with the ~30 services in `docs/plan.md` §4.4 plus those the seed matrix needs (`azure-batch`, `sql-managed-instance`, `entra-application-proxy`), each with `data-model.md` Service.id, Service.name, Service.category
- [ ] T018 Run `npx vitest run tests/content` and fix until T012–T014 pass

**Checkpoint**: schemas, catalogs and helpers are in place and tested

---

## Phase 3: User Story 1 - Validate the question bank on demand (Priority: P1) 🎯 MVP

**Goal**: one command checks every question and reports each problem with file, field and message,
or prints a summary (FR-014–FR-021)

**Independent Test**: `npm run validate:content -- --dir tests/fixtures/content/broken` exits 1 and
lists one issue per broken fixture; the `valid` fixture exits 0 with a summary (quickstart.md §2)

### Tests for User Story 1 ⚠️ write first, confirm they fail

- [ ] T019 [P] [US1] Create fixture banks:
  - `tests/fixtures/content/valid/` with small `catalog/skills.json` and `catalog/services.json`, and 4 questions under `questions/<domain>/`: one `single`, one `multi`, one verified with evidence, and one unverified without evidence
  - `tests/fixtures/content/empty/` with the same catalogs and an empty `questions/` folder
- [ ] T020 [P] [US1] Create `tests/fixtures/content/broken/` with the `valid` catalogs and one question file per issue code and edge case in spec.md: malformed JSON, unknown field, file name ≠ id, wrong subfolder, id prefix ≠ domain, reserved type `case-study`, single with 2 answers, multi with 1 answer, multi with every option correct, answer id not an option, missing distractor note, note on a correct option, unknown skill, skill from another domain, unknown service, `http://` ref, non-Learn ref, verified without evidence, verified without `verifiedAt`, `verifiedAt` while unverified, evidence URL not in refs, and two pairs of duplicates (same id in two files; same scenario and question differing only in case and punctuation)
- [ ] T021 [US1] Write `tests/content/validate.test.ts` covering:
  - every issue code in `data-model.md` (ValidationIssue.code) with the expected file and field
  - all problems reported in one run
  - `EMPTY_BANK` for the `empty` fixture
  - a correct `Summary` (total, byDomain, byType, unverified) for the `valid` fixture
  - a `verifiedAt` one day after today's UTC date is accepted; two days after is rejected
  - assertions check that the expected code is present for each file, not an exact issue count, because some broken files (e.g. the duplicate-id pair) also trigger other codes
- [ ] T022 [P] [US1] Write `tests/content/cli.test.ts` calling the exported `main(argv)` against `contracts/cli.md`:
  - exit 0 on `valid`, 1 on `broken` and `empty`
  - exit 2 for a missing `--dir` and for an unknown option
  - `--help` exits 0
  - `--json` returns a parseable report
  - issues go to stderr and the summary to stdout

### Implementation for User Story 1

- [ ] T023 [US1] Implement `validateBank(files, catalogs)` in `src/content/validate.ts`:
  - **parse pass:** `PARSE_ERROR` for invalid JSON
  - **schema pass:** map Zod issues to `SCHEMA` with dotted field paths, and the reserved types to `UNSUPPORTED_TYPE`
  - **cross-field pass on parsed questions:**
    - `data-model.md` Question.id: `FILENAME_MISMATCH`, `ID_DOMAIN_MISMATCH`, plus `FOLDER_MISMATCH` against the path
    - Question.skill and Question.domain: `UNKNOWN_SKILL`
    - Question.services: `UNKNOWN_SERVICE`
    - Question.answer and Question.type: `ANSWER_SHAPE`
    - Question.distractorNotes: `DISTRACTOR_NOTES`
    - Question.verified, Question.verifiedAt, Question.evidence and Evidence.url: `VERIFICATION`, including dates more than one day after today's UTC date
  - **bank pass:** `DUPLICATE_ID` and `DUPLICATE_CONTENT` (each reported once, all files in `related`), and `EMPTY_BANK`
  - **summary:** per `data-model.md`
  - no fs, no console, no throws
- [ ] T024 [P] [US1] Implement `formatReport(report)` in `src/content/report.ts`, producing the text layout in `contracts/cli.md` "Text output" (issues grouped by file in path order, count line, success summary); issues with no file (`EMPTY_BANK`, `CATALOG`) are printed first under a "General" heading
- [ ] T025 [US1] Implement `scripts/validate-content.ts` per `contracts/cli.md`:
  - parse `--dir`, `--json` and `--help`
  - find every `*.json` under `<dir>/questions/` recursively and read the two catalog files
  - pass repo-relative paths with forward slashes to `validateCatalogs` and `validateBank`
  - print to stderr/stdout and set exit codes 0/1/2
  - export `main(argv)` and run it only when the file is executed directly
- [ ] T026 [US1] Run `npx vitest run tests/content` until T021 and T022 pass, then run quickstart.md §2 by hand
- [ ] T027 [P] [US1] Implement `scripts/bench-content.ts`: generate 200 valid questions (from the real catalogs) in a temp folder, run `main(['--dir', tmp])`, print elapsed time and fail if ≥ 5 s (SC-001)
- [ ] T028 [P] [US1] Write `content/README.md`: folder layout, how to add a question by copying one (SC-005), the field rules (link to `specs/001-content-system/data-model.md`), the verification process (draft → checked → verified, from `data-model.md` "State transitions") and the rule that editing a verified question's answer, options or notes resets it to unverified

**Checkpoint**: the validator works on fixtures; US1 is demoable from the terminal

---

## Phase 4: User Story 2 - Seed question bank ready to study (Priority: P2)

**Goal**: 20 scenario questions in an 8/5/4/3 split, checked against Microsoft Learn with
recorded evidence and approved by the user (FR-023–FR-026a)

**Independent Test**: `npm run validate:content` exits 0 and reports 20 questions (8 infra,
5 identity, 4 data, 3 bcdr), at least 3 multi; `seed-review.md` shows evidence for all 20 (quickstart.md §1, §8)

**Depends on**: US1 (the validator checks the seeds)

### Tests for User Story 2 ⚠️ write first, confirm they fail

- [ ] T029 [US2] Write `tests/content/seed.test.ts`. It holds the 20 seed ids from plan.md "Seed Content Matrix" as a constant, loads the real `content/` through `validateBank`, and asserts:
  - the report is `ok`
  - all 20 seed ids exist in the bank
  - among the seed set: split infra 8, identity 5, data 4, bcdr 3 (FR-023); at least 3 `multi` and each difficulty at least 3 times (FR-025); all 20 have at least 1 evidence entry (SC-003)
  - no assertion on the total bank size, so later features can add questions

### Implementation for User Story 2

- [ ] T030 [P] [US2] Write the 8 infra seed questions (matrix rows 1–8 in plan.md "Seed Content Matrix") as `content/questions/infra/<id>.json` with `verified: false`, following `contracts/content-files.md` and FR-024 (a named organisation, at least one explicit requirement or constraint, "which … should you recommend?")
- [ ] T031 [P] [US2] Write the 5 identity seed questions (matrix rows 9–13) as `content/questions/identity/<id>.json` with `verified: false`
- [ ] T032 [P] [US2] Write the 4 data seed questions (matrix rows 14–17) as `content/questions/data/<id>.json` with `verified: false`
- [ ] T033 [P] [US2] Write the 3 bcdr seed questions (matrix rows 18–20) as `content/questions/bcdr/<id>.json` with `verified: false`
- [ ] T034 [US2] Verification pass (research.md R9, FR-026), for each of the 20 questions:
  - fetch every Learn page in `refs` and check the correct answer and each distractor note against it
  - correct or replace anything the page does not support
  - record `evidence` entries (`data-model.md` Evidence.url, Evidence.quote): quotes copied exactly, 20–400 characters
  - keep `verified: false`
  - run `npm run validate:content` after each domain
- [ ] T035 [US2] Create `specs/001-content-system/seed-review.md`: one row per question with id, skill, the correct answer, the evidence quote(s) with links, anything changed during T034, and an empty "Approved (y/n)" column
- [ ] T036 [US2] **STOP: user review gate (FR-026a).** Ask the user to fill in `seed-review.md`. Then, only for approved rows, set `verified: true` and `verifiedAt` to the approval date (`data-model.md` Question.verified, Question.verifiedAt); fix or replace rejected questions and offer them for review again
- [ ] T037 [US2] Run `npm test` and `npm run validate:content` and confirm `tests/content/seed.test.ts` (T029) passes and at least 18 of 20 are verified (SC-003)

**Checkpoint**: the bank holds 20 valid, evidenced seed questions

---

## Phase 5: User Story 3 - Invalid content cannot be merged (Priority: P3)

**Goal**: every push and pull request runs the full gate; a failure blocks the merge (FR-022)

**Independent Test**: a pull request with a broken question fails the `CI` check with the
validator's message in the log (quickstart.md §7)

**Depends on**: US1 (`validate:content` exists). Works with fixtures alone if US2 is not done yet.

- [ ] T038 [US3] Create `.github/workflows/ci.yml` (name `CI`), triggered on `push` and `pull_request`. On `ubuntu-latest` it runs these steps in order:
  - `actions/setup-node` with `node-version-file: .nvmrc` and npm cache
  - `npm ci`, `npm run typecheck`, `npm run lint`, `npm run validate:content`, `npm test`, `npm run build`
- [ ] T039 [US3] Add a "CI and merge protection" section to `content/README.md` explaining the check and the one-time GitHub branch protection setting for `main` (quickstart.md §7)
- [ ] T040 [US3] **Ask the user first (it pushes to GitHub):** push the branch, open a draft pull request (in the GitHub web page: the `gh` CLI is not installed) and confirm `CI` passes. Then push a commit that breaks one question, confirm the check fails with the validator's message, and revert that commit

**Checkpoint**: CI guards `main`

---

## Phase 6: User Story 4 - Browse the seed questions in the app (Priority: P3)

**Goal**: a read-only question list, grouped by domain, that works offline and at 400px
(FR-027–FR-032)

**Independent Test**: quickstart.md §5 and §6: 20 questions grouped by domain, answers revealable,
"Unverified" badges, no horizontal scroll at 400px, works offline in `npm run preview`, and an
error screen when content is broken

**Depends on**: US1 (`validateBank`, `formatReport`). Shows the seed questions if US2 is done;
otherwise it can be developed against the `valid` fixture.

- [ ] T041 [US4] Create `src/content/bank.ts`:
  - load the question files with `import.meta.glob('/content/questions/**/*.json', { query: '?raw', import: 'default', eager: true })` and both catalogs as `?raw` imports
  - run `validateCatalogs` and `validateBank` (research.md R4)
  - export `loadBank()`, which returns either `{ ok: true, questions, byDomain, catalogs }` or `{ ok: false, report }`
- [ ] T042 [P] [US4] Create `src/components/QuestionCard.tsx`:
  - shows scenario, question text and options, with a skill title and difficulty label
  - the "Show answer" toggle marks the correct options and shows the explanation, the note per wrong option and Learn links (`target="_blank" rel="noopener noreferrer"`)
  - an "Unverified" badge when `verified` is false
  - wraps long text with no fixed widths, for 400px
- [ ] T043 [P] [US4] Create `src/components/ContentErrorScreen.tsx` that renders `formatReport(report)` as a readable list of file, field and message (FR-031)
- [ ] T044 [US4] Create `src/pages/QuestionListPage.tsx`:
  - sections per domain, in the order infra, identity, data, bcdr, each with its exam title and weight from the catalog and a question count
  - a `QuestionCard` for each question, sorted by id
  - no state beyond show/hide and nothing written to storage (FR-032)
- [ ] T045 [US4] Update `src/App.tsx` to call `loadBank()` and render `QuestionListPage` or `ContentErrorScreen`. Update `src/main.tsx` to register the service worker with `registerSW({ immediate: true })` from `virtual:pwa-register`, and add `vite-plugin-pwa/client` to the `tsconfig.json` types
- [ ] T046 [US4] Manual demo per quickstart.md §5 and §6:
  - 400 × 800 responsive view with no horizontal scroll, on both the question list and the error screen (Constitution III)
  - any question's answer and explanations are reached in under 3 taps or clicks (SC-006)
  - `npm run build && npm run preview`, then offline reload still works
  - breaking a question makes `npm run build` fail and `npm run dev` show the error screen
  - record the results in `specs/001-content-system/seed-review.md` under a "Demo check" heading

**Checkpoint**: all four stories work

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T047 Run the full gate defined in `package.json` locally: `npm run typecheck && npm run lint && npm run validate:content && npm test && npm run build && npm run bench:content`; fix anything that fails
- [ ] T048 [P] Walk through every section of `specs/001-content-system/quickstart.md` and correct any command or expected output that changed during implementation
- [ ] T049 [P] Remove the temporary Sync Impact Report comment from `.specify/memory/constitution.md` (the constitution says to delete it before committing) and delete the stale "Open: User Story 4" note in `specs/001-content-system/checklists/requirements.md`
- [ ] T050 Tick the completed tasks in `specs/001-content-system/tasks.md` and confirm every FR and SC in spec.md is covered (FR-001–FR-032, SC-001–SC-006)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks all stories
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after US1 (needs the validator)
- **US3 (Phase 5)**: after US1; independent of US2 and US4
- **US4 (Phase 6)**: after US1; best after US2 so the demo shows the seed questions
- **Polish (Phase 7)**: after all stories

### Story order

```text
Setup → Foundational → US1 ─┬─▶ US2 (seeds) ─▶ US4 demo with seeds
                            ├─▶ US3 (CI)
                            └─▶ US4 (page, can start on fixtures)
```

### Within each story

- Fixtures and tests first, confirmed failing, then implementation
- Schema → validator core → formatter → CLI → app
- T036 (user review) is a hard stop: nothing is marked verified without the user's approval

## Parallel Opportunities

- Setup: T003–T007 together after T001–T002
- Foundational: T009–T013 and T016–T017 together; T015 after T009 and T010
- US1: T019, T020 and T022 together; T024, T027 and T028 alongside T025
- US2: T030–T033 (one domain folder each) together
- After US1: US3 (T038–T039) and US4 (T041–T044) can run alongside US2's verification work

## Parallel Example: User Story 2

```bash
Task: "Write the 8 infra seed questions in content/questions/infra/"
Task: "Write the 5 identity seed questions in content/questions/identity/"
Task: "Write the 4 data seed questions in content/questions/data/"
Task: "Write the 3 bcdr seed questions in content/questions/bcdr/"
```

## Parallel Example: User Story 4

```bash
Task: "Create src/components/QuestionCard.tsx"
Task: "Create src/components/ContentErrorScreen.tsx"
```

## Implementation Strategy

### MVP first (User Story 1)

1. Phases 1–2: app skeleton, schemas, catalogs
2. Phase 3: validator with fixtures and tests
3. **Stop and check**: quickstart.md §2–§4

### Incremental delivery

1. Add US2 → 20 evidenced seed questions → user review (T036)
2. Add US3 → CI on GitHub (needs the user's go-ahead to push, T040)
3. Add US4 → question list page → manual demo (T046), which meets Constitution Principle I
4. Polish → merge

The feature is mergeable only when all four stories are done: the constitution requires the
in-app demo (US4) and the CI gate (US3).

## Notes

- [P] tasks touch different files and have no unfinished dependencies
- Commit after each task or logical group
- Two tasks need the user: T036 (approve seed questions) and T040 (push to GitHub)
