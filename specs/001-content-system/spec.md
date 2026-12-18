# Feature Specification: Question Content System

**Feature Branch**: `001-content-system`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Build a content system for an AZ-305 study app. Questions are JSON files
validated against a TypeScript/Zod schema (domain, skill, type, scenario, options, answer,
explanation, distractorNotes, services, refs, difficulty). Include a CLI validator that
fails CI on invalid or duplicate questions, and seed 20 scenario-style questions
weighted toward the infrastructure domain."

## Clarifications

### Session 2026-12-18

- Q: Should this feature include a small read-only page in the app that lists the 20 seed
  questions, or is the command-line validator the whole demo? → A: Include a read-only page that
  lists the seed questions with answers, explanations, wrong-option notes and Learn links; usable at
  400px and offline.
- Q: Who checks a seed question against Microsoft Learn before it can be marked verified, and
  how? → A: Claude fetches each linked Learn page, checks the answer and every wrong-option note
  against it, and records the supporting passage on the question; questions are marked verified only
  after the user reviews the set before merge.

## User Scenarios & Testing *(mandatory)*

The people involved are the **content author** (the learner, writing or generating questions with
Claude) and, later, the **study app**, which reads the question bank to run practice sessions.

### User Story 1 - Validate the question bank on demand (Priority: P1)

The author adds or edits a question file and runs one validation command. It checks every question
in the bank and either confirms that all of them are valid or lists each problem with its file, the
field, and what is wrong. When anything is invalid, the command reports failure.

**Why this priority**: every later feature (practice, flashcards, dashboard, mock exam) depends on
content being complete and well formed. Without the validator, bad content reaches the app unnoticed.

**Independent Test**: create a small bank with one valid question and several deliberately broken
ones (missing explanation, answer pointing at a missing option, duplicate id, non-Learn reference).
Run the validator. The valid question passes, each broken question is reported with a specific
message, and the command reports failure.

**Acceptance Scenarios**:

1. **Given** a bank where every question is valid, **When** the author runs the validator,
   **Then** it reports success with the total number of questions, counts per domain and the
   number of unverified questions.
2. **Given** a question with no explanation, **When** the validator runs, **Then** it reports that
   file and the `explanation` field as invalid and the run fails.
3. **Given** two files that use the same question id, **When** the validator runs, **Then** both
   files are named in a duplicate-id error and the run fails.
4. **Given** two questions with the same scenario and question text (ignoring case, whitespace and
   punctuation), **When** the validator runs, **Then** both are named in a duplicate-content error
   and the run fails.
5. **Given** several invalid questions, **When** the validator runs, **Then** all problems are
   reported in one run, not only the first.

---

### User Story 2 - Seed question bank ready to study (Priority: P2)

The bank ships with 20 scenario-style AZ-305 questions in the same format as real exam items: a
company situation with requirements and constraints, followed by "which service or design should you
recommend?". The questions are weighted toward the infrastructure domain. Each question explains
why the correct answer fits and why each wrong option fails, and links to Microsoft Learn.

**Why this priority**: the validator protects content, but the seed questions are what makes the
practice-mode feature (Feature 2) usable straight away, and they prove that the format works for
real exam topics.

**Independent Test**: run the validator on the seed bank. It passes with exactly 20 questions in the
expected per-domain split. A reviewer reads any question and its explanations and can follow every
Microsoft Learn link to a page that supports the stated answer.

**Acceptance Scenarios**:

1. **Given** the seed bank, **When** the validator runs, **Then** it reports 20 valid questions:
   8 infrastructure, 5 identity/governance/monitoring, 4 data storage and 3 business continuity.
2. **Given** any seed question, **When** a reviewer reads it, **Then** it has a scenario with at
   least one explicit requirement or constraint, an explanation of the correct answer, a note for
   every wrong option, and at least one Microsoft Learn link.
3. **Given** a seed question whose answer was confirmed against its Microsoft Learn page, **When**
   the bank is inspected, **Then** that question is marked verified with the date of verification
   and the quoted Learn passage that supports it; any question that could not be confirmed stays
   unverified.
4. **Given** the seed questions with their recorded Learn passages, **When** the user reviews the
   set before merge, **Then** only the questions the user approves are marked verified.

---

### User Story 3 - Invalid content cannot be merged (Priority: P3)

Every push and pull request runs the validator automatically. If any question is invalid or
duplicated, the check fails and the change cannot be merged to `main`.

**Why this priority**: the constitution requires content validation as a merge gate. It matters
once content is produced in batches, but the on-demand validator (Story 1) already gives most of
the value on its own.

**Independent Test**: open a pull request that adds a question with an answer referring to an
option that does not exist. The automated check fails and shows the validator's error message.
Fix the question; the check passes.

**Acceptance Scenarios**:

1. **Given** a pull request that adds an invalid question, **When** automated checks run,
   **Then** the content check fails and its log shows the validator's error.
2. **Given** a pull request with only valid content, **When** automated checks run, **Then** the
   content check passes.

---

### User Story 4 - Browse the seed questions in the app (Priority: P3)

The learner opens the study app and sees the question bank as a list, grouped by domain. Each
question shows its scenario, question text and options. The learner can reveal the correct answer,
the explanation, the note for each wrong option and the Microsoft Learn links. This is a read-only
view: no scoring, no progress tracking and no saved state. Those come with practice mode
(Feature 2).

**Why this priority**: it makes the feature demoable in the app (Constitution Principle I), proves
the content loads in the app and works offline, and gives Feature 2 a starting point.

**Independent Test**: start the app, open the question list on a 400px-wide window with the network
turned off, and confirm all 20 seed questions appear under their domains and each one's answer and
explanations can be revealed.

**Acceptance Scenarios**:

1. **Given** the app is running with the seed bank, **When** the learner opens the question list,
   **Then** all 20 questions are shown, grouped by domain, with a count per domain.
2. **Given** a question in the list, **When** the learner reveals its answer, **Then** the correct
   option(s) are marked and the explanation, the note for each wrong option and the Learn links are
   shown.
3. **Given** a 400px-wide window and no network connection, **When** the learner uses the list,
   **Then** every question can be read and revealed with no horizontal page scroll.
4. **Given** an unverified question, **When** it appears in the list, **Then** it is visibly
   labelled "Unverified".

### Edge Cases

- **Malformed file**: a file that is not valid JSON is reported with its path and a parse-error
  message; the other files are still validated.
- **Empty bank**: a bank with no question files fails validation with a "no questions found" error,
  so that a wrong path does not silently pass.
- **Unknown fields**: a field that is not part of the format (such as a typo like `explaination`)
  is reported as an error, not ignored.
- **File and id mismatch**: a question whose file name does not match its id is reported.
- **Wrong-domain id**: a question whose id prefix (e.g. `infra-`) does not match its domain is
  reported.
- **Wrong folder**: a question stored outside its domain's subfolder is reported.
- **Answer shape**: a single-answer question with zero or several answers, or a multiple-answer
  question with fewer than two answers or with every option marked correct, is reported.
- **Distractor notes**: a wrong option with no note, or a note keyed to an option that does not
  exist or is a correct answer, is reported.
- **Unknown skill or service**: a skill not listed for that domain in the skills catalog, or a
  service not in the services catalog, is reported.
- **Non-Learn reference**: a reference that is not an `https://learn.microsoft.com/` URL is
  reported.
- **Reserved question types**: a question with a type planned for later features (yes/no series,
  case study, ordering, board) is reported as not yet supported.
- **Verified without evidence**: a question marked verified with no evidence, no verification
  date, or evidence from a URL that is not one of its references is reported.
- **Invalid content in the app**: if the bank contains an invalid question while the app is being
  built or run locally, the app does not show partial or broken content; it fails to build (or shows
  a clear error naming the problem), using the same rules as the validator.

## Requirements *(mandatory)*

### Functional Requirements

**Question format**

- **FR-001**: Each question MUST be stored as its own file in the repository's content folder, and
  the file name MUST match the question id. The file MUST be in the subfolder for its domain
  (e.g. `infra/`).
- **FR-002**: Each question MUST have: id, domain, skill, type, scenario, question text, options,
  answer, explanation, distractor notes, services, references, difficulty, and verification status.
- **FR-003**: The id MUST be lowercase, follow the pattern `<domain>-<topic>-<NNN>` (e.g.
  `infra-compute-012`), and start with the question's own domain.
- **FR-004**: The domain MUST be one of: identity (identity, governance and monitoring), data
  (data storage), bcdr (business continuity) or infra (infrastructure).
- **FR-005**: The skill MUST be one of the sub-skills listed for that domain in a skills catalog
  that follows the official AZ-305 study guide (skills measured as of 2026-04-17).
- **FR-006**: In this feature, the type MUST be single (exactly one correct option) or multi (two or
  more correct options, but not every option). The other types in the plan (yes/no series, case study, ordering, board)
  are reserved and MUST be rejected until a later feature defines them.
- **FR-007**: A question MUST have between 3 and 6 options with unique option ids and non-empty
  text; every answer MUST refer to an existing option id, with no repeats.
- **FR-008**: The scenario, question text and explanation MUST be non-empty, with no leading or
  trailing whitespace.
- **FR-009**: Distractor notes MUST contain exactly one non-empty note for each wrong option and no
  note for any correct option.
- **FR-010**: Services MUST list at least one service, each one from a services catalog of Azure
  services (starting with the roughly 30 core services named in the project plan).
- **FR-011**: References MUST contain at least one URL, and every reference MUST be an `https`
  URL on `learn.microsoft.com`.
- **FR-012**: Difficulty MUST be 1, 2 or 3.
- **FR-013**: Each question MUST carry a verified flag. A verified question MUST also record the
  date it was verified and verification evidence: at least one short passage quoted from one of its
  Learn references, with the URL it came from. An unverified question MUST NOT carry a verification
  date; it MAY carry evidence gathered so far.
- **FR-013a**: Every evidence URL MUST be one of the question's own references.

**Validator**

- **FR-014**: The validator MUST check every question in the content folder against FR-001 to
  FR-013a in a single run.
- **FR-015**: The validator MUST detect duplicate ids across all files.
- **FR-016**: The validator MUST detect duplicate questions: two questions whose scenario and
  question text are identical after ignoring case, whitespace and punctuation.
- **FR-017**: For each problem, the validator MUST report the file, the field (where one applies)
  and a readable explanation; it MUST report all problems found, not stop at the first.
- **FR-018**: The validator MUST end with a failure status if any problem is found, and a success
  status otherwise.
- **FR-019**: On success, the validator MUST print a summary: total questions, count per domain,
  count per type, and number of unverified questions.
- **FR-020**: The validator MUST work with no network connection (it does not check that
  reference links are reachable).
- **FR-021**: The skills catalog and services catalog MUST themselves be checked: no duplicate
  entries, and every skill belongs to a valid domain.

**Automation**

- **FR-022**: The validator MUST run automatically on every push and pull request, and a failure
  MUST block merging to `main`.

**Seed content**

- **FR-023**: The seed set MUST be exactly 20 questions (the ids listed in the plan's seed
  matrix), split 8 infra, 5 identity, 4 data and 3 bcdr, roughly following the exam weights with extra weight on infrastructure.
- **FR-024**: Each seed question MUST be scenario-style: a described organisation with at least one
  explicit requirement or constraint (such as cost, RPO/RTO, region, compliance or private-only
  access), asking which service or design to recommend.
- **FR-025**: The seed set MUST include at least 3 multiple-answer questions and cover each
  difficulty level at least 3 times.
- **FR-026**: For each seed question, Claude MUST fetch the linked Learn page(s), check the correct
  answer and every wrong-option note against them, and record the supporting passage(s) as evidence.
  Any answer or note the pages do not support MUST be corrected or the question replaced.
- **FR-026a**: Seed questions MUST be marked verified only after the user has reviewed the set
  (question, answer and evidence) and approved them before merge; questions the user does not
  approve MUST stay unverified.

**Question browser**

- **FR-027**: The app MUST include a read-only question list page that shows every question in the
  bank, grouped by domain, with the number of questions per domain.
- **FR-028**: Each question MUST show its scenario, question text and options, with the answer
  hidden until the learner reveals it. Revealing MUST show the correct option(s), the explanation,
  the note for each wrong option and the Learn links (opening in a new tab).
- **FR-029**: Unverified questions MUST be visibly labelled "Unverified" in the list.
- **FR-030**: The page MUST work with no network connection after the first load (apart from opening
  Learn links) and MUST be fully usable at 400px width with no horizontal page scroll.
- **FR-031**: The app MUST read questions using the same format rules as the validator; invalid
  content MUST NOT be shown in the app.
- **FR-032**: The page MUST NOT record answers, scores or progress; it is a viewer only.

### Key Entities

- **Question**: one exam-style item. Key attributes are id, domain, skill, type, scenario, question
  text, options, correct answer(s), explanation, a note per wrong option, related services,
  Microsoft Learn references, difficulty, and verification status with date and evidence. It
  belongs to exactly one domain and one skill.
- **Verification evidence**: a short passage quoted from a Learn page, with its URL, showing that
  the page supports the question's answer. Attached to a question; every question verified needs
  at least one.
- **Option**: one answer choice within a question, with a short id (unique within the question)
  and text.
- **Domain**: one of the four AZ-305 exam areas, with its exam weight range.
- **Skill**: a sub-skill from the official study guide (for example, "Recommend a compute
  solution"), belonging to one domain. Used later to group results and flashcards.
- **Service**: an Azure service with a stable id (for example, `app-service`), used to tag
  questions now and shared with the architecture board later.
- **Validation report**: the list of problems (file, field, message) or the success summary
  produced by one validator run.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The validator checks a 200-question bank (the project's target size) in under
  5 seconds on a typical laptop.
- **SC-002**: For each of the edge cases listed above, a deliberately broken sample is caught, and
  its error message names the file and the problem clearly enough to fix it without reading the
  validator's code.
- **SC-003**: 100% of the 20 seed questions pass validation, all 20 carry Learn evidence, and at
  least 18 of the 20 are approved by the user and marked verified when the feature is complete.
- **SC-004**: An invalid question in a pull request is blocked from merging 100% of the time,
  with the reason visible in the check's log.
- **SC-005**: A new author can add a valid question by copying an existing one and running the
  validator, in under 10 minutes and without other documentation.
- **SC-006**: With the network turned off and the window at 400px wide, a learner can open the
  question list and read the answer and explanations of any of the 20 seed questions in under
  3 taps or clicks, with no horizontal scrolling.

## Assumptions

- **Single author:** there is one author (the learner), often working with Claude. There are no
  accounts, roles or editing tools inside the app; questions are edited as files.
- **Hosting:** the repository is hosted on GitHub, so pull-request checks use the free GitHub
  Actions tier, in line with the constitution.
- **Domain split:** the 8/5/4/3 split mirrors the project plan's ~65/55/45/35 question targets,
  scaled to 20 and rounded towards infrastructure.
- **Duplicate detection:** only exact matches after normalisation count as duplicates. Near-duplicates
  (rephrased questions) are not detected in this feature.
- **Links are not checked:** the validator does not check whether reference links resolve (it must
  work offline); broken links are found during manual verification.
- **Catalogs start small:** the services catalog starts with the core services in plan §4.4 and
  grows with later features. The board feature (Feature 4) will add icons and categories to the same
  service ids instead of creating a second list.
- **Verification:** "verified" means Claude has checked the question against the linked Learn page
  and recorded the supporting passage, and the user has reviewed and approved it. Learn pages
  change; re-verifying older content is out of scope for this feature.
- **No ids reused:** question ids are never reused once published, because later features store
  progress by question id.
