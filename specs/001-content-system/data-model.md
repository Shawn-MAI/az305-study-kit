# Data Model: Question Content System

**Feature**: `001-content-system` | **Date**: 2026-12-18
**Basis**: `docs/plan.md` §8 (`Domain`, `Question`), extended by the spec and clarifications.
The runtime schemas (Zod) are the source of truth; the TypeScript types are inferred from them.
The JSON file formats are specified in [contracts/content-files.md](./contracts/content-files.md).

## Differences from plan §8

| Plan §8 | This feature | Why |
|---|---|---|
| `skill: string` (free text, e.g. "Recommend a compute solution") | `skill`: a skill **id** from the skills catalog | FR-005; stable ids survive Microsoft rewording a bullet |
| `type`: 6 values | Only `single` and `multi` accepted; the other 4 rejected as "not yet supported" | FR-006 |
| no verification fields | `verified`, `verifiedAt`, `evidence` | FR-013, clarification Q2 |
| `services: string[]` | ids from the services catalog | FR-010 |
| `Attempt`, `Card`, `Diagram` | not part of this feature | used by Features 2, 3 and 4 |

## Entities

### Domain

| Field | Type | Rules |
|---|---|---|
| `id` | `"identity" \| "data" \| "bcdr" \| "infra"` | fixed set (FR-004) |
| `title` | string | verbatim from the study guide |
| `weight` | `{ min: number, max: number }` | percentages; `0 < min ≤ max ≤ 100` |
| `groups` | SkillGroup[] | at least 1 |

Stored in `content/catalog/skills.json`. Exactly the 4 domains, each once.

### SkillGroup

| Field | Type | Rules |
|---|---|---|
| `id` | string | kebab-case, unique across the catalog, e.g. `infra-compute` |
| `title` | string | verbatim study-guide heading, e.g. "Design compute solutions" |
| `skills` | Skill[] | at least 1 |

### Skill

| Field | Type | Rules |
|---|---|---|
| `id` | string | kebab-case, unique across the catalog, starts with its domain id, e.g. `infra-compute-containers` |
| `title` | string | verbatim study-guide bullet, e.g. "Recommend a container-based solution" |

A skill belongs to exactly one group and therefore one domain (FR-021).

### Service

| Field | Type | Rules |
|---|---|---|
| `id` | string | kebab-case, unique, e.g. `app-service` |
| `name` | string | official product name, e.g. "Azure App Service" |
| `category` | `"compute" \| "data" \| "network" \| "identity" \| "integration" \| "monitoring" \| "management"` | plan §4.3 categories, plus `management` for Policy, Management Groups, Backup and Site Recovery |

Stored in `content/catalog/services.json`. Feature 4 (board) will add icon and other fields to the
same entries; ids never change.

### Question

| Field | Type | Rules (FR) |
|---|---|---|
| `id` | string | `^(identity\|data\|bcdr\|infra)-[a-z0-9]+(-[a-z0-9]+)*-\d{3}$`; prefix equals `domain`; equals file name without `.json` (FR-001, FR-003) |
| `domain` | Domain id | FR-004 |
| `skill` | Skill id | exists in catalog **and** belongs to `domain` (FR-005) |
| `type` | `"single" \| "multi"` | reserved: `yesno-series`, `case-study`, `order`, `board` → "not yet supported" error (FR-006) |
| `scenario` | string | non-empty, no leading/trailing whitespace (FR-008) |
| `question` | string | same as `scenario` |
| `options` | Option[] | 3–6 items, unique `id`s (FR-007) |
| `answer` | string[] | each an existing option id, no repeats; `single` → exactly 1; `multi` → at least 2 and fewer than the number of options (FR-007, edge case "Answer shape") |
| `explanation` | string | non-empty, trimmed (FR-008) |
| `distractorNotes` | `Record<optionId, string>` | keys = exactly the options **not** in `answer`; each value non-empty, trimmed (FR-009) |
| `services` | string[] | at least 1, unique, each a Service id (FR-010) |
| `refs` | string[] | at least 1, unique, each `https://learn.microsoft.com/...` (FR-011) |
| `difficulty` | `1 \| 2 \| 3` | FR-012 |
| `verified` | boolean | FR-013 |
| `verifiedAt` | `YYYY-MM-DD` | required when `verified` is true and must be a real date, no later than tomorrow's date in UTC (the one-day allowance covers the author's time zone, UTC+7, against CI in UTC); forbidden when false |
| `evidence` | Evidence[] | at least 1 when `verified` is true; optional when false (FR-013, FR-013a) |

Unknown fields anywhere → error (edge case "Unknown fields").

### Option

| Field | Type | Rules |
|---|---|---|
| `id` | string | single lowercase letter `a`–`f`, unique within the question |
| `text` | string | non-empty, trimmed |

### Evidence

| Field | Type | Rules |
|---|---|---|
| `url` | string | after normalisation (drop fragment, locale segment and trailing slash) equals one of the question's `refs` (FR-013a) |
| `quote` | string | 20–400 characters, copied from the Learn page |

### ValidationIssue and ValidationReport (not stored; produced by each run)

| Field | Type | Notes |
|---|---|---|
| `code` | see below | stable, used by tests and `--json` output |
| `file` | string | path relative to the repo root; `null` for bank-level issues (e.g. empty bank) |
| `field` | string \| null | dotted path, e.g. `options[2].text`, `distractorNotes.c` |
| `message` | string | readable, says what is wrong and what is expected |
| `related` | string[] | other files involved (duplicates) |

`ValidationReport = { ok: boolean, issues: ValidationIssue[], summary: Summary }`, where `Summary`
is `{ total, byDomain: Record<Domain, number>, byType: Record<Type, number>, unverified }`.
`ok` is true when `issues` is empty.

Issue codes:

| Code | Raised when |
|---|---|
| `EMPTY_BANK` | no question files found |
| `PARSE_ERROR` | file is not valid JSON |
| `SCHEMA` | a field is missing, has the wrong type, fails a format rule, or is unknown |
| `UNSUPPORTED_TYPE` | `type` is one of the reserved later types |
| `FILENAME_MISMATCH` | file name ≠ `id` + `.json` |
| `ID_DOMAIN_MISMATCH` | id prefix ≠ `domain` |
| `FOLDER_MISMATCH` | file is not in `content/questions/<domain>/` for its `domain` |
| `UNKNOWN_SKILL` | skill id not in catalog, or in another domain |
| `UNKNOWN_SERVICE` | service id not in catalog |
| `ANSWER_SHAPE` | answer count wrong for the type, unknown option id, or repeated id |
| `DISTRACTOR_NOTES` | missing note for a wrong option, note for a correct or non-existent option |
| `VERIFICATION` | verified without date or evidence, date when unverified, future date, evidence URL not in refs |
| `DUPLICATE_ID` | same id in more than one file (reported once, all files in `related`) |
| `DUPLICATE_CONTENT` | same normalised scenario + question in more than one file |
| `CATALOG` | skills or services catalog invalid (duplicate ids, bad domain, missing fields) |

## State transitions

Question verification status (the only lifecycle in this feature):

```text
draft (verified: false, no evidence)
  └─ Claude checks Learn pages ─▶ checked (verified: false, evidence recorded)
        ├─ user approves ─▶ verified (verified: true, verifiedAt, evidence)
        └─ user rejects ─▶ stays checked; Claude fixes or replaces the question
```

Editing a verified question's answer, options or notes resets it to `verified: false` without
`verifiedAt`. This is an authoring rule documented in the content README; the validator cannot
detect it without history.

## Relationships

```text
Domain 1──* SkillGroup 1──* Skill 1──* Question *──* Service
                                       Question 1──* Option
                                       Question 1──* Evidence (url ∈ Question.refs)
```
