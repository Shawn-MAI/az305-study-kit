# Question content

Everything the study app teaches lives here as JSON. The validator checks it on every push and
before every build, and the app refuses to show content that fails.

```text
content/
├── catalog/
│   ├── skills.json      # AZ-305 domains → skill groups → skills (study guide, outline 2026-04-17)
│   └── services.json    # Azure services that questions can be tagged with
└── questions/
    ├── identity/        # one file per question: <id>.json
    ├── data/
    ├── bcdr/
    └── infra/
```

## Add a question

1. Copy an existing question in the right domain folder and rename it to the new id, e.g.
   `questions/infra/infra-network-004.json`. Ids look like `<domain>-<topic>-<NNN>` and are never
   reused or renamed once merged.
2. Edit the fields. Every rule is listed in
   [`specs/001-content-system/data-model.md`](../specs/001-content-system/data-model.md); the main ones:
   - `skill` is an id from `catalog/skills.json` **in the same domain**.
   - `type` is `single` (exactly one answer) or `multi` (two or more, not all).
   - `options`: 3–6, ids `a`–`f`. `answer` lists option ids.
   - `distractorNotes` has exactly one note per **wrong** option and none for correct ones.
   - `services` are ids from `catalog/services.json`. Add a service there if it is missing.
   - `refs` are `https://learn.microsoft.com/...` links (at least one).
   - Set `"verified": false` and leave out `verifiedAt` (see below).
3. Run the validator and fix what it reports:

   ```bash
   npm run validate:content
   ```

## Verification

A question moves through three states:

```text
draft     verified: false, no evidence
  → checked   verified: false, evidence recorded
  → verified  verified: true, verifiedAt, evidence   (only after the user approves it)
```

- **Checked**: someone (usually Claude) opened every Learn page in `refs`, confirmed it supports the
  correct answer and each distractor note, and recorded `evidence`: short quotes (20–400 characters)
  copied from those pages, each with the `url` it came from (one of the question's `refs`).
- **Verified**: the user reviewed the question and its evidence and approved it. Only then set
  `"verified": true` and `"verifiedAt": "YYYY-MM-DD"` (the approval date).
- **Editing a verified question's answer, options or notes resets it**: set `verified` back to
  `false`, remove `verifiedAt`, and re-check the evidence. The validator cannot detect this, so it is
  up to the author.

Unverified questions are shown with an "Unverified" badge, and later features keep them out of mock
exams.

## Useful commands

```bash
npm run validate:content                                         # check content/
npm run validate:content -- --json                               # machine-readable report
npm run validate:content -- --dir tests/fixtures/content/broken  # see every kind of error
npm run bench:content                                            # 200-question timing check
```

## CI and merge protection

Every push and pull request runs the **CI** workflow (`.github/workflows/ci.yml`): type-check, lint,
content validation, unit tests and a production build. If any question is invalid, the
"Validate content" step fails and its log shows the validator's message.

The workflow only *reports* failures. To make it **block** merges to `main`, turn this on once in
GitHub (the repository is public, so this works on the free plan):

**Settings → Branches → Add branch protection rule** for `main` → **Require status checks to pass
before merging** → select **CI**.
