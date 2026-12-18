# Quickstart: Question Content System

How to run and check the feature end to end. Each scenario names the requirement or success
criterion it proves. Formats: [content files](./contracts/content-files.md),
[validator CLI](./contracts/cli.md), [data model](./data-model.md).

## Prerequisites

- Node 24 (`nvm use` reads `.nvmrc`), npm 11.
- `npm ci` from the repo root.

## 1. Validate the seed bank (US1, US2: FR-014–FR-019, FR-023–FR-025, SC-003)

```bash
npm run validate:content
```

Expected: exit code `0`, and the summary shows 20 questions: infra 8, identity 5, data 4, bcdr 3;
single 15, multi 5. `unverified` is 20 until the seed review (§8) is done, then at most 2.

## 2. See errors reported (US1, SC-002)

```bash
npm run validate:content -- --dir tests/fixtures/content/broken
echo $?    # 1
```

Expected: at least one entry for each broken fixture (one fixture per edge case in the spec), each
naming the file, the field and the problem, all in a single run. Some fixtures raise more than one
issue (for example, a duplicate id also breaks the file-name or folder rule).

```bash
npm run validate:content -- --dir tests/fixtures/content/empty   # EMPTY_BANK, exit 1
npm run validate:content -- --dir does-not-exist                 # exit 2
```

## 3. Unit tests (Constitution IV)

```bash
npm test
```

Expected: all tests pass, including one test per issue code and the CLI exit-code tests.

## 4. Speed (SC-001)

```bash
npm run bench:content   # generates 200 valid questions in a temp folder and times the validator
```

Expected: under 5 seconds (about 20 ms on a recent laptop).

## 5. Browse the questions (US4: FR-027–FR-032, SC-006)

```bash
npm run dev     # open the URL it prints
```

Expected: the question list shows 20 questions grouped by domain with counts. "Show answer" marks
the correct option(s) and shows the explanation, a note for each wrong option and Learn links
(opening in a new tab). Unverified questions show an "Unverified" badge. Reloading keeps nothing.

**400px check:** browser dev tools → responsive mode, 400 × 800. No horizontal page scroll; every
answer can be revealed.

**Offline check** (the service worker only runs in a production build):

```bash
npm run build && npm run preview
```

Open the preview URL once, then in dev tools set Network → Offline and reload. The list still
loads and every answer can be revealed.

## 6. Invalid content never reaches the app (FR-031)

Break a seed question (for example, delete its `explanation`), then:

- `npm run build` fails at the validation step with the same message as the CLI.
- `npm run dev` shows an error screen naming the file and the problem instead of the list.

Undo the change afterwards.

## 7. CI gate (US3: FR-022, SC-004)

Push the branch and open a pull request in the GitHub web page (the `gh` CLI isn't needed). The **CI** workflow runs typecheck, lint, content
validation, tests and build. To check that it blocks merges, push a commit with a broken question:
the check fails with the validator's message in its log. Then revert it.

One-time GitHub setting (user): **Settings → Branches → add a rule for `main` → Require status
checks to pass → select `CI`**. Without this rule the check reports failures but does not block
the merge.

## 8. Seed verification review (FR-026, FR-026a)

Open `specs/001-content-system/seed-review.md`. It lists each seed question with its answer and the
Learn quotes Claude recorded. Mark each row approved or not. Claude then sets `verified: true` and
`verifiedAt` on approved questions only, and step 1 must still pass.
