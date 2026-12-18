# Contract: Content Validator CLI

## Invocation

```text
npm run validate:content [-- [--dir <path>] [--json]]
node scripts/validate-content.ts [--dir <path>] [--json]
```

| Option | Default | Meaning |
|---|---|---|
| `--dir <path>` | `content` | content root; must contain `catalog/` and `questions/` (used by tests with fixture folders) |
| `--json` | off | print the `ValidationReport` as JSON on stdout instead of text |
| `--help` | | print usage, exit 0 |

No network access. No files are written.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | bank and catalogs are valid |
| `1` | one or more validation issues |
| `2` | usage or I/O error: unknown option, `--dir` missing, catalog file missing or unreadable |

## Text output

Issues go to **stderr**, one block per issue, grouped by file in path order, then a count:

```text
content/questions/infra/infra-compute-004.json
  ANSWER_SHAPE  answer[0]  "e" is not an option id (options are a, b, c, d)
  DISTRACTOR_NOTES  distractorNotes  missing note for wrong option "c"

content/questions/data/data-relational-001.json
  DUPLICATE_ID  id  "data-relational-001" is also used by content/questions/data/data-sql-001.json

✗ 3 issues in 2 files (22 files checked)
```

The success summary goes to **stdout**:

```text
✓ 20 questions valid
  infra 8 · identity 5 · data 4 · bcdr 3
  single 15 · multi 5
  unverified 2
```

## JSON output (`--json`)

The `ValidationReport` from [data-model.md](../data-model.md) on stdout, whatever the result.
The exit code still follows the table above.

```json
{
  "ok": false,
  "issues": [
    {
      "code": "ANSWER_SHAPE",
      "file": "content/questions/infra/infra-compute-004.json",
      "field": "answer[0]",
      "message": "\"e\" is not an option id (options are a, b, c, d)",
      "related": []
    }
  ],
  "summary": { "total": 22, "byDomain": { "identity": 5, "data": 5, "bcdr": 3, "infra": 9 },
               "byType": { "single": 17, "multi": 5 }, "unverified": 4 }
}
```

## Module interface (shared with the app)

`src/content/validate.ts` exports pure functions used by the CLI, the app and the tests:

```ts
validateCatalogs(skillsText: string, servicesText: string): CatalogResult
validateBank(files: { path: string; text: string }[], catalogs: Catalogs): ValidationReport
```

`path` is relative to the repo root with forward slashes. Neither function reads files, logs or
throws on invalid content; problems come back as issues. Later features (practice mode, the
dashboard) import the typed `Question[]` from `src/content/bank.ts`, which only returns content
when the report is `ok`.
