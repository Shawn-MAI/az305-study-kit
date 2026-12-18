# Implementation Plan: Question Content System

**Branch**: `001-content-system` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Set up the app (stack from `docs/plan.md` §7) and add its content layer. AZ-305 questions are JSON
files under `content/questions/`, checked against Zod schemas and two catalogs (skills from the
official study guide, Azure services). One pure validation core is shared by a Node CLI (used
locally and in GitHub Actions), the production build (which refuses invalid content) and the app.
The app gets a read-only question list page that works offline and at 400px. The feature ships
20 seed questions (8 infra, 5 identity, 4 data, 3 bcdr), each checked against Microsoft Learn with
quoted evidence and approved by the user before being marked verified.

## Technical Context

**Language/Version**: TypeScript 6.0.x (strict, `erasableSyntaxOnly`) on Node 24 LTS

**Primary Dependencies**: Vite 8, React 19, Tailwind CSS 4 (`@tailwindcss/vite`), Zod 4,
`vite-plugin-pwa` 2 (offline). Dev: Vitest 5, ESLint 10 + `typescript-eslint` 8

**Storage**: JSON files in the repo (`content/`), bundled at build time. No browser storage in
this feature (the page records nothing, FR-032)

**Testing**: Vitest unit tests (validation core and CLI); manual demo gate for the page (400px,
offline)

**Target Platform**: modern evergreen browsers, mobile and desktop; static hosting (Azure Static
Web Apps free tier, deployed in Feature 11). CLI on Node 24 (macOS locally, Ubuntu in CI)

**Project Type**: single-page web app plus a Node CLI script in the same package

**Performance Goals**: validate a 200-question bank in under 5 s (SC-001); the page shows its list
on first render without network requests

**Constraints**: offline after first load; usable at 400px with no horizontal page scroll; free
tiers only; no backend; no runtime content fetching

**Scale/Scope**: 20 questions now, ~200 by the end of the project; 4 domains, 12 skill groups,
49 skills, ~33 services; 1 page

No NEEDS CLARIFICATION items remain; the decisions are in [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / rule | How this plan complies | Pre-research | Post-design |
|---|---|---|---|
| I. One feature, one branch, demoable | Branch `001-content-system` (created by hand: no git extension, see note). Demo = question list page via `npm run dev` (clarification Q1) | ✅ | ✅ |
| II. Verified, schema-validated content | Zod schemas + catalogs; explanation and ≥1 Learn ref required; `verified` flag with evidence; CI fails on invalid or duplicate items (FR-014–FR-022). No AI verdicts in this feature | ✅ | ✅ |
| III. Offline, free tier, 400px | Content bundled; service worker precaches the app (R7); GitHub Actions free tier; 400px check in quickstart §5 | ✅ | ✅ |
| IV. Tested core logic | Validation core is pure TypeScript (no React/DOM) with Vitest tests per issue code (R11). Scoring, SM-2 and the board engine are not in this feature | ✅ | ✅ |
| V. Fixed stack, minimal dependencies | Vite, React, TS strict, Tailwind, Zod. One extra runtime-adjacent dependency, `vite-plugin-pwa`, justified below. No backend | ✅ | ✅ |
| Content constraints | Single `content/` folder, loaded at build time; stable ids; outline date 2026-04-17 recorded in `skills.json`; no icons in this feature | ✅ | ✅ |
| Quality gates | CI runs typecheck, lint, validate, test, build; manual 400px + offline demo before merge | ✅ | ✅ |

**Dependency justifications (Principle V)**

| Dependency | Replaces | Why plain code will not do |
|---|---|---|
| `vite-plugin-pwa` (build-time; adds a ~few-KB service worker and `workbox-window` at runtime) | a hand-written service worker | Cache versioning and update handling are easy to get wrong; this is the standard Vite way and is needed for FR-030 |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks` (dev only) | — | Lint is a constitution quality gate |
| `@types/node` (dev only) | — | Type-checking the CLI script |

**Notes**

- The git extension that creates branches is not installed (constitution TODO BRANCH_AUTOMATION);
  the branch was created with `git checkout -b`.
- TypeScript is pinned to 6.0.x, not the latest 7.x, because `typescript-eslint` does not yet
  support 7 (research R2). This is a version choice inside the fixed stack, not a deviation.

Result: **PASS**, no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-content-system/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R11
├── data-model.md        # Phase 1: entities, rules, issue codes
├── quickstart.md        # Phase 1: run and check guide
├── contracts/
│   ├── content-files.md # content layout and JSON shapes
│   └── cli.md           # validator CLI and shared module interface
├── checklists/
│   └── requirements.md  # spec quality checklist
├── seed-review.md       # created during implementation: seed questions + evidence for approval
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
content/
├── README.md                     # how to add a question; verification rules
├── catalog/
│   ├── skills.json               # 4 domains, 12 groups, 49 skills (study guide 2026-04-17)
│   └── services.json             # ~33 Azure services
└── questions/
    ├── identity/                 # 5 seed questions
    ├── data/                     # 4
    ├── bcdr/                     # 3
    └── infra/                    # 8

src/
├── content/                      # pure TypeScript, no React/DOM (shared with the CLI)
│   ├── schema.ts                 # Zod schemas + inferred types
│   ├── catalogs.ts               # validateCatalogs()
│   ├── validate.ts               # validateBank(): schema pass, cross-field pass, duplicates
│   ├── normalize.ts              # duplicate key, Learn URL normalisation
│   ├── report.ts                 # text formatter for reports (CLI and error screen)
│   └── bank.ts                   # app-side loader: import.meta.glob → validateBank → Question[]
├── components/
│   ├── QuestionCard.tsx          # scenario, options, reveal answer/explanation/notes/refs
│   └── ContentErrorScreen.tsx    # shown when the bank is invalid
├── pages/
│   └── QuestionListPage.tsx      # grouped by domain, counts
├── App.tsx
├── main.tsx                      # also registers the service worker
└── index.css                     # Tailwind import

scripts/
├── validate-content.ts           # CLI: reads files, calls validateBank, prints, exit codes
└── bench-content.ts              # SC-001: 200 generated questions, timed

tests/
├── content/
│   ├── schema.test.ts
│   ├── validate.test.ts          # one test per issue code / edge case
│   ├── catalogs.test.ts
│   └── cli.test.ts               # exit codes, --dir, --json
└── fixtures/content/
    ├── valid/                    # small valid bank + catalogs
    ├── broken/                   # one file per edge case
    └── empty/                    # catalogs, no questions

.github/workflows/ci.yml          # typecheck → lint → validate:content → test → build
.nvmrc                            # 24
index.html, vite.config.ts, tsconfig.json, eslint.config.js, package.json
```

**Structure Decision**: a single package at the repo root. `src/content/` is the shared core,
written so that Node can run it directly (type stripping) and Vite can bundle it. Content stays
outside `src/` because it is data written by authors, not code. Later features add `src/pages/`,
`src/visuals/` and other folders next to these.

**npm scripts**: `dev`, `build` (runs `validate:content` then `vite build`), `preview`,
`typecheck` (`tsc --noEmit`), `lint`, `test` (`vitest run`), `validate:content`, `bench:content`.

## Seed Content Matrix

The 20 seed questions, chosen to cover different skill groups and the plan's weighting. Topics are
starting points: if a Learn page does not support the intended answer, the question is changed
during verification (FR-026).

| # | Id | Skill (study guide) | Type | Diff. | Scenario focus |
|---|---|---|---|---|---|
| 1 | `infra-compute-001` | Recommend a container-based solution | single | 2 | Microservices, small team, scale to zero → Container Apps vs AKS |
| 2 | `infra-compute-002` | Recommend a serverless-based solution | single | 3 | Functions needing VNet access and no cold starts → hosting plan choice |
| 3 | `infra-compute-003` | Recommend a compute solution for batch processing | single | 1 | Large parallel rendering jobs → Azure Batch |
| 4 | `infra-network-001` | Recommend a load-balancing and routing solution | single | 2 | Global HTTP app, WAF, path routing → Front Door |
| 5 | `infra-network-002` | Recommend a connectivity solution that connects Azure resources to on-premises networks | multi | 2 | Private, predictable link with failover → ExpressRoute + VPN backup |
| 6 | `infra-network-003` | Recommend a solution to optimize network security | single | 2 | PaaS reachable only privately → private endpoint vs service endpoint |
| 7 | `infra-app-001` | Recommend a messaging architecture | single | 2 | Ordered processing with transactions → Service Bus sessions |
| 8 | `infra-migration-001` | Recommend a solution for migrating databases | single | 2 | SQL Server with Agent jobs, cross-database queries → SQL Managed Instance |
| 9 | `identity-auth-001` | Recommend a solution to manage secrets, certificates, and keys | single | 1 | App reads Key Vault without stored credentials → managed identity |
| 10 | `identity-auth-002` | Recommend a solution for authorizing access to on-premises resources | single | 2 | Remote users reach an on-premises web app with Entra sign-in, no VPN |
| 11 | `identity-governance-001` | Recommend a structure for management groups, subscriptions, and resource groups, and a strategy for resource tagging | multi | 2 | Enforce rules across many subscriptions → management groups + Azure Policy |
| 12 | `identity-governance-002` | Recommend a solution for identity governance | single | 2 | Regular review of guest access → access reviews |
| 13 | `identity-monitoring-001` | Recommend a solution for routing logs | multi | 1 | Logs to Log Analytics and 2-year archive → diagnostic settings targets |
| 14 | `data-relational-001` | Recommend a solution for database scalability | single | 2 | Very large, fast-growing OLTP database → Hyperscale |
| 15 | `data-relational-002` | Recommend a database service tier and compute tier | single | 1 | Intermittent, unpredictable use → serverless compute tier |
| 16 | `data-semi-001` | Recommend a solution for storing semi-structured data | single | 2 | Global users, low-latency writes in several regions → Cosmos DB multi-region writes |
| 17 | `data-unstructured-001` | Recommend a data storage solution to balance features, performance, and costs | multi | 1 | Rarely read data kept 7 years → archive tier + lifecycle management |
| 18 | `bcdr-dr-001` | Recommend a recovery solution for Azure and hybrid workloads that meets recovery objectives | single | 1 | VMs to a second region, RPO of minutes → Site Recovery |
| 19 | `bcdr-ha-001` | Recommend a high availability solution for relational data | single | 3 | Region-level failover with one connection string → failover groups |
| 20 | `bcdr-backup-001` | Recommend a backup and recovery solution for unstructured data | multi | 3 | Blobs safe from deletion and tampering → soft delete, versioning, immutability |

Checks against the spec: 8/5/4/3 split (FR-023); 5 `multi` (FR-025 needs ≥3); difficulty 1 ×6,
2 ×11, 3 ×3 (each ≥3, FR-025); every scenario has an explicit constraint (FR-024).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations.
