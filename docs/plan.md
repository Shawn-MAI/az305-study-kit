# AZ-305 Study Kit — Project Plan

Study app, architecture board and learning visualizations. Built with Claude Code and GitHub Spec Kit.
Prepared December 18, 2026. Exam outline: skills measured as of April 17, 2026.

---

## 1. Overview

A personal web app for AZ-305 (Designing Microsoft Azure Infrastructure Solutions) prep, built around one loop:

**Study a domain → answer scenario questions / design on the board → misses become flashcards → spaced repetition brings them back → the dashboard says what to study next.**

Three pillars:

- **Study & practice:** study plan, scenario question bank, flashcards, mock exam.
- **Architecture board:** a draw.io-style canvas where you connect Azure services and each connection is validated (supported, conditional, unsupported).
- **Visual explainers:** interactive visuals for topics that are hard to grasp as text (redundancy, RPO/RTO, SLA, routing, identity).

## 2. Exam domains and weights

| Domain | Weight | Planned questions (~200) |
|---|---|---|
| Design identity, governance & monitoring | 25–30% | ~55 |
| Design data storage solutions | 20–25% | ~45 |
| Design business continuity solutions | 15–20% | ~35 |
| Design infrastructure solutions | 30–35% | ~65 |

Infrastructure carries the most points, so it gets the most questions, board challenges and study hours.

> **Reminder:** passing AZ-305 alone does not award the Azure Solutions Architect Expert credential; the AZ-104 Azure Administrator Associate certification is also required. Check this before booking.

## 3. Features

### 3.1 MVP

1. **Study plan:** 6-week schedule mapped to domains and sub-skills, with checkboxes, hours per domain and Microsoft Learn links.
2. **Question bank:** scenario questions (company, requirements, constraints → which service or design to recommend). Each explains why the right answer fits and why each wrong option fails.
3. **Practice modes:** by domain, weighted random mix by exam weight, timed mock exam.
4. **Weak spots → flashcards:** every wrong answer or failed board requirement creates a flashcard for its sub-skill, scheduled with SM-2 spaced repetition.
5. **Dashboard:** accuracy per domain and sub-skill, multiplied by exam weight, gives a ranked "study this next" list.

### 3.2 Later

- Real exam formats: case studies (one long scenario, 4–6 questions), "Does this solution meet the goal? Yes/No" series, drag-and-drop ordering.
- Comparison cheat sheets (Cosmos DB vs SQL DB vs Table Storage; Front Door vs App Gateway vs Traffic Manager).
- "Explain like an architect" button using Claude's API for deeper explanations.

## 4. Architecture board

### 4.1 What the user does

Drag Azure services from a categorized sidebar onto a free canvas, draw connections between them, pick the relation type, and get an instant verdict on each connection:

| Verdict | Example |
|---|---|
| Supported | App Service → Azure SQL via private endpoint |
| Supported with conditions | App Service → Storage over private network: needs VNet integration and Basic tier or higher |
| Unsupported / anti-pattern | Traffic Manager → private-only backend (DNS-based, cannot reach private IPs) |

Clicking a connection opens a panel with: why, what is required, an exam tip, and Microsoft Learn links.

### 4.2 How it works

```
Canvas (React Flow)  ->  Validation engine  ->  Rules knowledge base (JSON)
                              | unknown pair
                              v
                  "Not checked yet"  (MVP)
                  AI fallback via Claude API, labelled "AI opinion, unverified" (later)
```

- **Canvas:** React Flow (`@xyflow/react`) for drag-and-drop, edges, zoom, minimap and undo.
- **Icons:** Microsoft's official Azure Architecture Icons; check their usage terms before bundling.
- **Edge rules:** is this A → B connection valid, and under which conditions?
- **Diagram rules:** whole-design checks, e.g. single-region SQL when the scenario needs cross-region RPO < 1 h, or a public endpoint with no WAF in front.

### 4.3 Rule format

```ts
interface ServiceNode {
  id: "app-service" | "azure-sql" | "front-door" | ...;
  category: "compute" | "data" | "network" | "identity" | "integration" | "monitoring";
  props: { zoneRedundant?: boolean; region?: string; tier?: string; publicAccess?: boolean };
}

interface ConnectionRule {
  from: string; to: string;
  relation: "private-endpoint" | "vnet-integration" | "routes-traffic" | "triggers"
          | "replicates" | "authenticates" | "sends-logs" | "ingests";
  verdict: "supported" | "conditional" | "unsupported" | "anti-pattern";
  conditions?: string[];   // ["App Service tier >= Basic", "VNet integration enabled"]
  explanation: string;
  examTip?: string;
  refs: string[];          // Microsoft Learn URLs
}
```

### 4.4 Scope

The rules knowledge base is the real work, not the canvas. Start with about 30 core services and about 150 rules, then grow:

App Service, Functions, AKS, Container Apps, VMs, Azure SQL, Cosmos DB, Storage, Front Door, Application Gateway, Traffic Manager, Load Balancer, VNet, Private Endpoint, Azure Firewall, Entra ID, Managed Identity, Key Vault, Azure Monitor / Log Analytics, Event Grid, Service Bus, Event Hubs, Data Factory, Site Recovery, Azure Backup, API Management, Azure Policy, Management Groups, Bastion, VPN Gateway / ExpressRoute.

Generate rules in batches with Claude, then verify each against its Microsoft Learn reference.

## 5. Linking the board to studying

- **Challenge mode:** a scenario (e.g. global e-commerce, RPO 15 min, RTO 1 h, no public DB access, budget-sensitive) is designed on the board and graded per requirement (multi-region, private endpoints, geo-replication, WAF…).
- **Reference solutions:** after submitting, the model answer is shown beside your design with differences highlighted.
- **"Draw it" questions:** some quiz questions open the board instead of multiple choice.
- **Weak spots:** a failed requirement (e.g. "missed zone redundancy") creates a flashcard, same as a wrong answer.

## 6. Learning visualizations

| Topic | Visualization |
|---|---|
| Choosing compute | Interactive decision tree: answer questions → VM / AKS / App Service / Functions / Container Apps |
| Load balancing | Animated request flow: Front Door vs App Gateway vs Traffic Manager vs Load Balancer (global/regional, L4/L7) |
| Storage redundancy | LRS / ZRS / GRS / GZRS as copies across zones and regions; click "zone fails" or "region fails" to see what survives |
| RPO / RTO | Timeline slider: move the failure point, see data lost and downtime for each DR option |
| Composite SLA | Calculator: chain services, overall SLA multiplied out live |
| Identity | Animated flow: user → Entra ID → token → app → Managed Identity → Key Vault |
| Cosmos DB consistency | Slider across the five consistency levels showing latency vs consistency |

Build with D3 or plain SVG plus Framer Motion. Keep each visual as its own component under `/visuals`.

## 7. Tech stack

| Layer | Choice |
|---|---|
| Frontend | Vite + React + TypeScript + Tailwind |
| Board | React Flow (`@xyflow/react`) |
| Visuals | D3 / SVG + Framer Motion |
| Content | JSON files in repo, validated with Zod in CI |
| Progress | localStorage (MVP); FastAPI + SQLite or Azure Functions for sync (v2) |
| Deploy | Azure Static Web Apps, free tier |

## 8. Data model

```ts
type Domain = "identity" | "data" | "bcdr" | "infra";

interface Question {
  id: string;              // "infra-compute-012"
  domain: Domain;
  skill: string;           // "Recommend a compute solution"
  type: "single" | "multi" | "yesno-series" | "case-study" | "order" | "board";
  scenario: string;
  question: string;
  options: { id: string; text: string }[];
  answer: string[];
  explanation: string;
  distractorNotes: Record<string, string>;
  services: string[];
  refs: string[];
  difficulty: 1 | 2 | 3;
}

interface Attempt { questionId: string; correct: boolean; at: number; timeMs: number }

interface Card {
  id: string; questionId: string; skill: string;
  front: string; back: string;
  ease: number; intervalDays: number; due: number; reps: number; // SM-2
}

interface Diagram {
  id: string;
  nodes: ServiceNode[];
  edges: { from: string; to: string; relation: string }[];
}
```

## 9. Build plan with Spec Kit

### 9.1 Constitution

- Every new feature gets its own auto-created git branch at `/speckit.specify`.
- All content (questions, rules, challenges) is schema-validated; nothing ships without an explanation and at least one Microsoft Learn ref.
- Offline-first, free tiers only, usable at 400px wide.
- Unit tests for scoring, SM-2 and the validation engine.

### 9.2 Feature order

1. Content schema + validator + 20 seed questions
2. Practice mode with explanations
3. Flashcards from weak spots (SM-2)
4. Board v1: React Flow canvas, service palette, save/load JSON, export PNG
5. Rules engine v1: edge validation with 30-service knowledge base + explanation panel
6. Visuals pack 1: storage redundancy, RPO/RTO slider, composite SLA calculator
7. Diagram-level rules + challenge mode with requirement grading
8. Dashboard combining quiz, flashcard and challenge results
9. Visuals pack 2: compute decision tree, load-balancer flow, identity flow
10. AI fallback for unknown connections + "explain deeper"
11. Mock exam, case studies, deploy to Azure Static Web Apps

### 9.3 Starter prompts

**Feature 1: content system**

```
/speckit.specify Build a content system for an AZ-305 study app. Questions are JSON files
validated against a TypeScript/Zod schema (domain, skill, type, scenario, options, answer,
explanation, distractorNotes, services, refs, difficulty). Include a CLI validator that
fails CI on invalid or duplicate questions, and seed 20 scenario-style questions
weighted toward the infrastructure domain.
```

**Feature 4: architecture board**

```
/speckit.specify Build an architecture board using React Flow. Users drag Azure services
from a categorized palette onto a canvas and connect them by choosing a relation type.
Each edge is validated against a JSON rules knowledge base and coloured
supported / conditional / unsupported / anti-pattern. Clicking an edge opens a panel
with explanation, conditions, exam tip and Microsoft Learn links. Diagrams save to
localStorage and export as JSON and PNG.
```

## 10. Content plan

- Target ~200 questions, ~150 connection rules, ~15 board challenges.
- Generate in batches of 10 per sub-skill with Claude.
- Verify every item against the Microsoft Learn page in its refs. Azure services change, and the exam tests current features.
- Track a `verified` flag per item; unverified items are hidden from mock exams.

## 11. Open decisions

| Decision | Options | Suggestion |
|---|---|---|
| Exam date | Sets plan length | Decide before building the study plan page |
| Progress sync | localStorage vs backend | localStorage for MVP |
| Unknown connections | "Not checked yet" vs Claude API opinion | "Not checked yet" for MVP; AI later, clearly labelled |

## Sources

- Microsoft Learn, Study guide for Exam AZ-305: https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-305
