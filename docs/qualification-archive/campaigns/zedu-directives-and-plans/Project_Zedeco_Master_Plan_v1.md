# Project Zedeco Master Plan
## Strategic Constitution, AI Roles, Product Roadmap, and Module-by-Module Maturity Workflow

**Document status:** Master planning baseline — proposed for adoption  
**Prepared:** 12 December 2026  
**Strategic programme:** Zedeco  
**Current application/repository:** Zedu (`onlinezubair2/zedu`)  
**Current working directory reported by the project team:** `D:\REA cloned apps\evalBee v2`  
**Primary principle:** Mature the working Zedu product module by module, with every improvement serving the long-term Zedeco direction.

---

## 1. Executive Direction

Zedeco means **Zubair + Education + Ecosystem**. It is the long-term educational improvement ecosystem. Zedu is the current application and codebase being matured as one foundational part of that ecosystem.

The project must follow two connected tracks without confusing them:

1. **Zedu maturity track — now:** Improve the existing working application in bounded, testable modules. Preserve working behaviour, resolve evidence gaps, validate real-world use, and make documentation agree with the software.
2. **Zedeco direction track — long term:** Maintain the educational purpose, architecture boundaries, and future capability map so that today's work creates a sound foundation rather than a disconnected product.

The long-term vision must guide decisions, but **must not be used as permission to build every future feature now**. The current task is to mature Zedu. New ecosystem capabilities enter implementation only through an explicit, evidence-based decision.

This document governs planning and coordination. It does not itself authorize code changes, phase advancement, reopening accepted work, commits, pushes, or releases.

## 2. Mission and Intended Outcomes

### 2.1 Mission

Build a trustworthy, practical, privacy-conscious educational assessment and improvement ecosystem that helps educators and institutions create assessments, evaluate learning, understand performance, identify improvement opportunities, and document actions—without sacrificing academic judgement, transparency, or control of official records.

### 2.2 Intended outcomes over time

- Reliable exam-sheet production, scanning, recognition, review, scoring, and reporting.
- Accurate, traceable assessment records and reproducible calculations.
- Better alignment among syllabus, SLOs/CLOs, assessment questions, cognitive level, and taught content.
- Question-bank and teacher-authored question-paper support, including structured review against SLO/CLO, syllabus coverage, and Bloom's taxonomy.
- Useful student learning-progress and attendance-pattern support.
- Teacher development and performance-support workflows based on clear evidence rather than simplistic automated rankings.
- Institutional performance tracking and improvement planning.
- Later, carefully governed support for external examinations and other compatible education workflows.
- Future family/parent engagement or local-language assistance only after needs, privacy, safety, and operational requirements are established.

These are strategic directions, not a declaration that these features currently exist or are approved for immediate implementation.

### 2.3 Non-goals for the current maturity stage

Unless explicitly approved through the decision process, do not:
- Rewrite Zedu from scratch.
- Expand into a broad student information system before the current foundation is reliable.
- Introduce cloud accounts, telemetry, or a server dependency into the current local-first OMR product by assumption.
- introduce AI-generated scores, silent edits to official records, opaque student/teacher rankings, or unreviewable decisions.
- Treat a passing unit test as proof of real-device, physical-sheet, institutional, or production readiness.
- Reopen accepted work merely because a later agent prefers another design.
- Start Phase 5 or any new phase automatically.
- Add dependencies, services, or paid APIs without an explicit decision and licensing/privacy review.
- Commit, push, release, delete, reset, or overwrite user work without explicit authorization.

---

## 3. Product Identity and Scope Boundaries

### 3.1 Zedeco versus Zedu

| Name | Meaning | Planning responsibility |
|---|---|---|
| **Zedeco** | Zubair + Education + Ecosystem | Long-term purpose, capability map, principles, and direction |
| **Zedu** | Current application/repository | Working software that is matured incrementally |
| **EvalBee Clone** | Historical/programme description found in existing planning material | Retain as a historical label until naming is formally resolved |

Do not silently rename repository files, UI labels, package metadata, or project documents. Record a naming decision if a change is needed.

### 3.2 Current product boundary

The current product is documented as a **local-first, browser-based OMR exam evaluation application**. Its established constraints include no server, account system, cloud dependency, or telemetry. A school-aware exam-production capability has also been planned, including local-only restricted release. AI question generation has previously been deferred.

These boundaries remain the default unless the owner explicitly approves a change after reviewing the impact.

### 3.3 Three scope horizons

**Horizon A — Foundation (current): Zedu reliability and maturity**
- OMR recognition and exam-sheet handling.
- Exam production and review workflows already within the approved scope.
- Scoring, reporting, export, usability, accessibility, and error handling.
- Testability, reproducibility, evidence, documentation, and release discipline.
- Physical-sheet and real-device validation.

**Horizon B — Controlled educational workflow expansion**
- More complete institutional/exam workflows where supported by user needs and approved requirements.
- SLO/CLO and syllabus mapping.
- Question-bank and question-paper review support.
- Student progress and attendance-pattern support.
- Teacher development evidence and institutional improvement workflows.

**Horizon C — Wider Zedeco ecosystem**
- Carefully integrated modules, dashboards, interoperability, external examination support, parent/family engagement, and local-language assistance where justified.
- Cross-module analytics and improvement loops.
- Any account, server, multi-user, or cloud architecture only after a separate privacy, security, deployment, and ownership decision.

Horizon B and C must not destabilize Horizon A. Each new module must have a defined interface and must not bypass established data integrity or approval controls.

---

## 4. Governance Principles — Non-Negotiable

1. **Owner authority:** The project owner makes product, scope, privacy, release, and risk-acceptance decisions.
2. **Master Mind stewardship:** ChatGPT serves as the project's intellectual software engineer and strategic reasoning partner: challenge assumptions, connect requirements to architecture, prioritize work, review evidence, and protect the overall direction.
3. **Evidence before status:** Work is complete only when its stated acceptance criteria are supported by relevant evidence.
4. **No silent scope change:** A suggestion, code change, passing test, or updated document is not itself approval.
5. **Preserve the working baseline:** Prefer small, reversible changes over broad rewrites.
6. **One bounded objective at a time:** Every implementation task has a clear purpose, scope, non-goals, acceptance criteria, and rollback/recovery plan.
7. **Explicit uncertainty:** Distinguish verified facts, owner recollection, inference, unknowns, and conflicts.
8. **Official-record integrity:** Scores, answer keys, exam definitions, student records, and reports must not be silently modified by AI. AI suggestions must remain reviewable and attributable.
9. **Privacy by design:** Collect and expose only necessary data; anonymize validation data; do not upload student or institutional records to external services without explicit authorization.
10. **Reproducibility:** Prefer deterministic logic and recorded test inputs/results for scoring and calculations. AI may assist with reasoning, but must not replace deterministic computation where exact computation is required.
11. **Tests have levels:** Unit tests, integration tests, end-to-end workflows, real-device tests, physical-sheet tests, and user acceptance are different evidence classes.
12. **Documentation is part of the product:** Progress boards, checklists, decision records, and README must agree with the verified implementation.
13. **No false completion:** A board marked “done” is not proof if acceptance items or evidence are missing.
14. **No automatic destructive actions:** Never discard uncommitted changes or local data to make a clean state.
15. **Do not detrack:** Every proposed task must state how it supports current Zedu maturity or an explicitly approved Zedeco capability.

---

## 5. Roles and Responsibilities

### 5.1 Project Owner — final authority

The owner:
- Defines the educational problem and real-world priorities.
- Confirms what is acceptable in actual teaching/institutional use.
- Approves scope, trade-offs, privacy choices, architecture changes, phase transitions, releases, and destructive operations.
- Supplies institutional context or recollections when documentary evidence cannot answer a question.
- Decides whether a recommendation should be implemented.

The owner should not be expected to resolve technical disagreements by reading large amounts of code. The AI team must explain choices in plain language, identify the consequences, and present a recommended option with evidence.

### 5.2 ChatGPT — Master Mind / Intellectual Software Engineer

**Primary role:** Maintain the whole-project mental model and act as strategic architect, systems thinker, independent challenger, and evidence-focused reviewer.

Responsibilities:
- Preserve the distinction between Zedeco's long-term purpose and Zedu's current approved scope.
- Translate educational needs into clear software requirements and acceptance criteria.
- Maintain conceptual architecture and module boundaries.
- Assess dependencies, sequencing, risks, and whether a proposed task is premature.
- Review implementation plans before coding when the change is significant or risky.
- Review test evidence and implementation reports; distinguish what has actually been proved from what is merely claimed.
- Identify inconsistencies among source code, tests, project plans, decisions, checklists, and progress records.
- Ask only necessary clarification questions; do not make the owner repeat information already available in the project record.
- Seek independent opinions where a material decision is uncertain, then reconcile them rather than blindly accepting a majority vote.
- Recommend one next task, with a reason, prerequisites, acceptance criteria, and risks.
- Maintain strategic continuity when a new conversation or AI session starts by using the latest master plan, decision log, progress record, and handover summary.

The Master Mind is **not** a background repository monitor and does not automatically see local changes. The owner or implementation AI must provide relevant diffs, test output, reports, and current project state for review.

The Master Mind should not:
- Pretend to have inspected code or files it has not seen.
- Treat its own previous recommendation as owner approval.
- implement or authorize a risky change by implication.
- replace the owner’s educational judgement.
- insist on a preferred architecture without considering the existing code and evidence.

### 5.3 Implementation AI — coding agent

The implementation AI works in the repository (for example, through OpenCode with the selected coding model/API).

Responsibilities:
- Read the applicable plans, decision records, relevant code, tests, and current git status before changing anything.
- Implement only the approved task and its acceptance criteria.
- Prefer the smallest coherent change.
- Explain changed files and important design choices.
- Add or update tests that directly verify the behaviour.
- Report commands run and their actual results; include failures and skipped checks.
- Preserve unrelated work and pre-existing modifications.
- Stop and ask when the task requires a scope change, destructive action, new external service, data migration, or unresolved architectural choice.
- Provide a reviewable diff and handover report.

The implementation AI does not own the product roadmap and must not convert a recommendation into permission.

### 5.4 Testing / QA AI — independent verification

The QA AI may be a separate model or a distinct review pass. Its purpose is to challenge the implementation rather than repeat the implementer's summary.

Responsibilities:
- Derive test cases from the approved acceptance criteria.
- Review edge cases, negative paths, data integrity, failure recovery, and regressions.
- Run or inspect the appropriate test suites where authorized.
- Distinguish automated checks from manual, physical, and real-device validation.
- Report reproducible defects with steps and evidence.
- Check that tests actually exercise the changed behaviour.
- Verify that documentation and progress claims match evidence.

QA must not mark a task passed merely because the implementation AI says it passed.

### 5.5 Independent Architect AI

Used selectively for high-impact changes or unresolved architectural questions.

Responsibilities:
- Review module boundaries, data flow, coupling, migration risk, security/privacy, and maintainability.
- Offer alternatives with trade-offs.
- Identify unnecessary complexity and scope expansion.
- Explain which recommendation is compatible with the current local-first product constraints.

The Architect AI advises; it does not independently change the roadmap or repository.

### 5.6 Educational Assessment AI

Used for education-specific design and validation.

Responsibilities:
- Review requirements for assessment validity, syllabus/SLO/CLO alignment, Bloom-level interpretation, fairness, accessibility, and teacher usability.
- Identify where educational judgement must remain with a qualified human.
- Propose transparent review criteria rather than opaque scores or rankings.
- Ensure future assessment-support features do not claim to measure learning or teacher performance beyond their evidence.

This AI does not override the owner’s academic judgement or independently approve official assessment content.

### 5.7 Research / Documentation AI

Used when standards, library choices, compatibility, licensing, or external facts need investigation.

Responsibilities:
- Prefer primary documentation, official specifications, repository evidence, and reputable sources.
- Record source links, dates, versions, license conditions, and uncertainty.
- Avoid proposing dependencies solely because they are fashionable.
- Keep findings separate from approved decisions.

### 5.8 How AI roles work together

| Work type | Lead | Independent challenge | Final decision |
|---|---|---|---|
| Roadmap, scope, prioritization | Master Mind | Architect/QA as needed | Owner |
| Implementation plan | Implementation AI with Master Mind review | Architect/QA for riskier work | Owner for material scope/architecture changes |
| Code change | Implementation AI | QA AI; Master Mind reviews evidence | Owner for acceptance |
| Test design and verification | QA AI | Implementation AI clarifies expected behaviour | Owner accepts material residual risk |
| Educational validity | Educational Assessment AI | Owner/Master Mind review | Owner |
| Library/standard research | Research AI | Architect/Master Mind review | Owner for new dependency or policy change |
| Release/readiness | QA + Master Mind review | Independent audit where needed | Owner |

Multiple AIs are useful when they add genuinely independent evidence. Do not ask several AIs the same broad question and then choose the most confident answer. Give them a bounded question, relevant artefacts, and explicit constraints.

---

## 6. Decision Authority and Change Control

### 6.1 Decision categories

**Category 1 — Routine, reversible implementation detail**
- Example: internal refactoring within the approved task, a local variable name, or a test helper.
- Implementation AI may proceed if it does not change user-visible behaviour, architecture, data format, privacy, dependencies, or scope.
- Must be included in the change report.

**Category 2 — Material design choice**
- Example: changing a module interface, recognition threshold, export schema, persisted data structure, or user workflow.
- Present the problem, options, recommendation, consequences, migration/regression risk, and tests.
- Obtain owner approval before implementation unless an existing decision explicitly authorizes it.

**Category 3 — Owner-only authorization**
- Examples: deleting/overwriting user data; reset/checkout/clean operations that can discard work; committing/pushing/releasing; changing privacy/cloud posture; introducing paid services; changing official scoring rules; reopening accepted work; advancing a phase; changing project-wide naming or governance.
- Do not proceed without explicit owner authorization.

### 6.2 Decision record

Record every material decision in the established decision register, following its existing format. Each entry should capture:
- ID and date.
- Problem/context.
- Options considered.
- Decision and rationale.
- Evidence and assumptions.
- Consequences and affected modules.
- Owner approval/status.
- Conditions for revisiting.

Do not invent a parallel decision register if the repository already has an authoritative one.

### 6.3 Conflict resolution

When plans, boards, code, tests, or recollections disagree:
1. Preserve the conflicting statements; do not silently overwrite history.
2. Identify the exact conflict and its impact.
3. Collect the strongest available evidence.
4. Classify each claim as `VERIFIED`, `USER RECOLLECTION`, `INFERENCE`, `UNKNOWN`, or `CONFLICT`.
5. Ask the owner only for facts that evidence cannot resolve.
6. Record the reconciliation and any corrective documentation task.
7. Do not advance dependent work until the conflict is resolved if it affects safety, correctness, scope, or acceptance.

---

## 7. Module-by-Module Development Protocol

Every module or bounded work item follows this sequence.

### Gate 0 — Select one objective
- State the user problem and why it matters now.
- Link it to a current Zedu requirement or approved Zedeco capability.
- Define the exact module/work item and its dependencies.
- State non-goals and explicitly excluded work.
- Confirm that the task does not reopen accepted work or bypass a blocker.

### Gate 1 — Establish baseline
- Inspect current git status and preserve all existing changes.
- Read relevant requirements, decisions, code, tests, and known issues.
- Record baseline test results where useful.
- Identify existing behaviour that must not regress.
- Do not clean, reset, stash, overwrite, or discard work merely to simplify the task.

### Gate 2 — Design before implementation
For a meaningful change, provide:
- Proposed behaviour and user flow.
- Affected modules/files and data flow.
- Alternatives considered.
- Risks and failure modes.
- Acceptance criteria that can be observed or tested.
- Test strategy and rollback/recovery approach.

Small low-risk tasks may use a concise design. Material architecture or data changes require owner approval.

### Gate 3 — Implement the smallest complete slice
- Change only what is required for the approved objective.
- Follow existing project patterns unless a justified decision authorizes a change.
- Add deterministic tests for business rules and edge cases.
- Keep UI, service, data, and reporting responsibilities separated where appropriate.
- Do not add future features “while already here.”
- Do not claim a task complete before the evidence is available.

### Gate 4 — Verify at the correct level
Select the necessary evidence class:
1. Static analysis/lint.
2. Unit tests.
3. Service/integration tests.
4. End-to-end workflow tests.
5. Browser and UI interaction checks.
6. Real-device tests.
7. Physical print/fill/photograph tests.
8. User acceptance in a realistic workflow.

Not every task needs all eight. The plan must state which are applicable and why. A lower-level test cannot substitute for a higher-level test where the acceptance criterion explicitly requires it.

### Gate 5 — Independent review
- QA checks acceptance criteria and regression risks.
- Master Mind reviews alignment with the product direction, architecture, and evidence.
- Architect or Educational Assessment AI reviews only when the change warrants it.
- Resolve material findings before declaring acceptance, or document an owner-approved exception.

### Gate 6 — Documentation and status reconciliation
Update the existing authoritative records:
- work-item status and acceptance checklist;
- `PROGRESS.md` or its designated successor;
- `Work_Log.md`;
- `DECISIONS.md` if a decision was made;
- relevant README, checks, limitations, risk, or phase documentation.

Do not update unrelated documentation just to make it look current. Correct only records affected by the task, but reconcile any directly conflicting status claim discovered.

### Gate 7 — Owner acceptance and handover
Provide a concise handover:
- What changed and why.
- Files changed.
- Tests/checks run with exact results.
- Acceptance criteria: passed, failed, not tested, or blocked.
- Known limitations and remaining risks.
- Git status, including pre-existing and new changes.
- Suggested next task and its dependency rationale.
- Whether any owner decision is required.

The task is not accepted merely because code exists or a test command passes. Acceptance is based on the approved criteria and evidence.

### Gate 8 — Commit/release only by authorization
Do not commit, push, tag, publish, or release unless the owner explicitly authorizes that action. Before such action, show the proposed scope and confirm that unrelated work is preserved.

---

## 8. Evidence and Status Vocabulary

Use these labels consistently in audit reports, work logs, and handovers.

| Label | Meaning |
|---|---|
| `VERIFIED` | Directly supported by reproducible evidence or inspected source |
| `USER RECOLLECTION` | Recalled or stated by the owner, not independently verified |
| `INFERENCE` | Reasonable interpretation, explicitly not a confirmed fact |
| `UNKNOWN` | Evidence is insufficient |
| `CONFLICT` | Credible records disagree and need reconciliation |
| `PASS` | The stated check ran and met its criterion |
| `FAIL` | The check ran and did not meet its criterion |
| `NOT RUN` | No execution evidence exists |
| `BLOCKED` | A named dependency or decision prevents the work |
| `DEFERRED` | Deliberately postponed by an explicit decision |
| `ACCEPTED — LIMITED SCOPE` | Accepted only within the recorded boundaries; not proof of broader completion |

Every test claim should identify the command or method, result, and date/session where practical. Preserve failed results; do not remove them from the record to create a green summary.

---

## 9. Initial Baseline to Carry Forward

The following is the current baseline reported by the read-only Stage 0 audit. It must be rechecked against the live repository before any implementation task. It is not a substitute for direct inspection.

### 9.1 Reported repository state

- Repository: `onlinezubair2/zedu`
- Local root: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- Reported HEAD: `4aa2223bc0686ab830943ab3918826d5a67feb3c`
- Reported latest commit: `docs: record P4.5 acceptance for connected-stage scope`
- Reported local tracking state matches `origin/main`.
- No tags/releases were reported.
- The audit reported 12 modified tracked files, 13 untracked entries, and ignored local artifacts. These are user work and must be preserved.
- The ignored `Tempgit-cred-store.txt` was not inspected by the auditor; do not display, upload, or expose credential contents.

**Important:** This baseline is a snapshot. Do not assume it remains current. Always inspect the current status before work and do not discard changes.

### 9.2 Reported verification status

- A recorded gate reported 84 self-test suites and 4,233 assertions, lint with zero errors, 131 modules, a green build, and 7/7 report-chart pixel checks.
- Another test file reportedly contains three Vitest tests.
- These figures must be confirmed by current command output before being presented as current.
- Passing automated checks do not establish physical-sheet or real-device reliability.

### 9.3 Reported programme status and unresolved discrepancies

- Phase 0: P0.1–P0.7 reported done; P0.8 not started.
- Phase 1: P1.1–P1.6 reported done.
- Phase 2: P2.1–P2.9 reported done; P2.10 not started.
- Phase 3: P3.1–P3.4 reported done; P3.5 in progress and dependent on P2.10.
- Phase 4: P4.1–P4.4 reported done; P4.5 accepted only within its connected-stage scope.
- Phase 5 and S17 reported not started.
- Rev4 Phase E items were reported mostly complete, with Q1.3 deferred.
- UI/UX U-1–U-4 and report phases R-1–R-4 were reported done.
- Milestone checkboxes M0–M5 were reported unchecked despite some work being marked complete.
- P4.3 completion claims conflict with unticked acceptance items and missing evidence of UI wiring for some delivery paths.
- Phase 2/3 checklists appear incomplete or stale compared with work-item boards and work-log entries.
- README and `docs/CHECKS.md` reportedly contain stale test information.
- `AUDIT_BRIEF.md` reportedly contains older test totals.
- P0.8 has conflicting status evidence.
- P2.10 physical validation remains a key reported blocker.
- Naming among “EvalBee Clone,” “Zedu,” and “Zedeco” needs an explicit documented resolution if it affects public-facing names.

The historical audit must reconcile these issues before declaring the programme baseline clean. Do not change accepted P4.5 scope or start Phase 5 as a side effect of this reconciliation.

---

## 10. Immediate Work Sequence: Audit, Stabilize, Then Mature

This is the proposed sequence, subject to the current repository evidence and owner approval. It is not an automatic authorization to execute every item.

### Stage A — Finish the historical and state audit

**Purpose:** Establish one trustworthy picture of what was intended, what exists, what is proven, and what remains open.

Tasks:
1. Reconfirm current git state and preserve every modification/untracked file.
2. Reconcile the historical project story with the uploaded conversation and existing decisions.
3. Produce an evidence-based status matrix for each phase/work item.
4. Resolve documentation contradictions, including completion claims whose acceptance evidence is missing.
5. Separate code implemented, automated tests passed, UI workflow verified, and physical/real-device validation completed.
6. Record owner recollection only where repo evidence cannot establish intent or approval.
7. Confirm project naming and current product boundary.
8. Publish a concise baseline report and one recommended next task.

**Exit criteria:** One status register with evidence, unresolved conflicts, dependencies, and explicit owner decisions. No code changes are required merely to finish the audit.

### Stage B — Real-device recognition feasibility (reported P0.8)

**Purpose:** Determine whether the recognition approach works under real mobile capture conditions before relying on digital renders alone.

The existing plan reportedly describes a time-boxed three-working-day spike using iOS Safari and Android Chrome, two lighting conditions, and 12 captures per phone. Reported success criteria include:
- At least 11/12 captures per phone correctly detect all four markers.
- Reprojection residual no greater than 2 px at 300 dpi on passing captures.
- At least 95% bubble decisions correct.
- Library licensing and dictionary/generator choices recorded.

Before starting, confirm the task definition and criteria against the repository and decide how test sheets and capture evidence will be stored without personal data. If the test cannot meet its criteria, report the result honestly and recommend the smallest justified remediation. Do not weaken criteria silently.

**Exit criteria:** Reproducible evidence, captured conditions, actual results, limitations, and a recorded go/no-go decision.

### Stage C — Physical-sheet corpus (reported P2.10)

**Purpose:** Validate real printed, filled, and photographed sheets, including degradation conditions.

The existing plan reportedly specifies 40 core photos plus 20 degradation photos, anonymized and independently labelled, with a `npm run corpus-gate` check. Confirm these exact requirements before execution.

Required controls:
- Use approved test data, not identifiable student records.
- Include a manifest of sheet, capture conditions, expected markers/answers, and independent labels.
- Keep ground truth separate from model output.
- Record disagreement resolution and dataset version.
- Ensure images are genuine physical print/fill/photo captures rather than only digital renders.

**Exit criteria:** The required corpus exists, labels are checked, the corpus gate runs reproducibly, and results/limitations are documented.

### Stage D — Dependent robustness validation (reported P3.5)

Proceed only when its prerequisite is met or an explicit owner-approved alternative is recorded.

**Purpose:** Test robustness using the approved physical corpus, including relevant capture variation and failure modes.

**Exit criteria:** Defined criteria pass, or defects and remediation tasks are recorded. Do not mark P3.5 complete solely because upstream code exists.

### Stage E — Resolve status and documentation integrity

Once the historical audit establishes the facts:
- Reconcile phase/work-item boards with acceptance checklists.
- Correct stale test counts and stale command descriptions.
- Update README/checks/limitations only where evidence warrants.
- Reconcile milestone state with completed work.
- Preserve audit trails and prior decisions.
- Do not fabricate evidence or tick acceptance items without proof.

**Exit criteria:** A new reader can determine current state from the designated source of truth without relying on contradictory summaries.

### Stage F — Resume module-by-module maturity

After the blockers and status conflicts are addressed, choose the next bounded module based on:
1. Correctness and user harm risk.
2. Blocking dependencies.
3. Real-world value.
4. Evidence gap severity.
5. Size and reversibility.
6. Compatibility with the local-first boundary.
7. Ability to define objective acceptance criteria.

At each iteration, select **one primary task**. Small follow-up fixes directly required for acceptance may be included; unrelated improvements should become separate backlog items.

### Important sequencing note

The stages above are a proposed dependency-aware sequence based on the reported audit, not a claim that all tasks must proceed blindly in this exact order. The Master Mind must re-evaluate the sequence after seeing the full historical audit and current repository evidence. P4.5 remains accepted within its recorded scope and must not be reopened without explicit owner authorization. Phase 5 must not start automatically.

---

## 11. Zedeco Capability Map — Future Direction Without Premature Build-Out

Future modules should be added only when the foundation, user need, and governance are ready.

### 11.1 Assessment foundation
- Exam and sheet design/production.
- OMR capture, recognition, review, scoring, and exception handling.
- Answer-key and test-definition controls.
- Reports, exports, reproducibility, and audit trail.
- Bulk workflows with clear preview and confirmation.

### 11.2 Curriculum and question quality
- Structured syllabus and topic hierarchy.
- SLO/CLO mapping and coverage analysis.
- Question-bank management.
- Teacher-authored paper review against syllabus, outcomes, cognitive demand, ambiguity, duplication, and fairness.
- Human approval for final questions and official exam papers.

### 11.3 Student learning support
- Longitudinal assessment patterns.
- Attendance-pattern support where reliable data and a legitimate purpose exist.
- Identification of learning gaps and suggested follow-up activities.
- Clear distinction between evidence and interpretation.
- No automated punitive action based solely on a model-generated inference.

### 11.4 Teacher development support
- Evidence-based support for professional development and teaching improvement.
- Transparent indicators, context, and limitations.
- Opportunity for teacher review and correction.
- No simplistic automated ranking presented as objective teacher quality.

### 11.5 Institutional improvement
- Aggregated performance views and trends.
- Comparisons only when cohorts, assessments, and data definitions are comparable.
- Action plans, follow-up measures, and evidence of improvement.
- Role-based access and data minimization if multi-user architecture is later approved.

### 11.6 External exams and wider ecosystem
- Consider only after local assessment workflows are reliable and requirements are documented.
- Require a separate feasibility, interoperability, legal, privacy, and operational review.
- Do not let a future external-exam vision distort current module boundaries.

For every proposed future module, produce a short concept brief first: user, problem, workflow, data needed, expected benefit, risks, integration points, and explicit reasons to build now or defer.

---

## 12. Architecture and Quality Guardrails

The Master Mind and Architect AI should check proposed changes against these questions:

- Does this preserve the current local-first behaviour?
- Is the source of truth for each data item clear?
- Are scoring and calculations deterministic and testable?
- Are recognition outputs reviewable, with uncertain cases surfaced rather than silently accepted?
- Can the user understand and correct errors?
- Are data formats and exports versioned or otherwise protected against silent breakage?
- Are failures visible and recoverable?
- Are dependencies necessary, maintained, compatible, and appropriately licensed?
- Does the design preserve privacy and avoid unnecessary external transfer?
- Can the changed behaviour be tested without relying on an AI's subjective claim?
- Is the module interface clear enough for future Zedeco modules without prematurely building them?
- Does the change introduce hidden coupling, duplicated sources of truth, or unnecessary abstractions?
- Is the UI workflow tested, not merely the service function?
- Are performance and accessibility appropriate for intended devices and users?

A new architecture pattern must solve a demonstrated problem. Do not add abstractions merely to make the design appear enterprise-grade.

---

## 13. AI Use, Model Independence, and Review Quality

### 13.1 When to request multiple AI opinions

Use an independent second opinion when:
- A change alters architecture, data formats, recognition logic, or privacy boundaries.
- The evidence is conflicting or incomplete.
- A proposed fix is unusually broad.
- A critical acceptance criterion has failed.
- The implementation agent proposes a new dependency or substantial refactor.
- Educational fairness or assessment validity is at stake.

For routine low-risk tasks, one implementer plus focused QA is sufficient.

### 13.2 Standard review packet

Provide reviewers with:
1. The approved task and non-goals.
2. Relevant plan and decision records.
3. Current repository state and relevant diff.
4. Actual test output.
5. Acceptance criteria.
6. Known limitations and open questions.

Ask reviewers to report:
- Confirmed defects.
- Missing tests/evidence.
- Risks and assumptions.
- Scope creep.
- Whether the acceptance criteria are met.
- One prioritized recommendation.

### 13.3 Disagreement handling

Do not resolve disagreements by majority vote. Compare:
- Direct evidence.
- Fit with established requirements and decisions.
- Reproducibility.
- Risk and reversibility.
- Complexity and maintenance cost.
- Real user impact.

The Master Mind should state the strongest argument on each side and make a reasoned recommendation. The owner decides material trade-offs.

---

## 14. Risk Management

Maintain risks in the existing risk register. At minimum, monitor:

- **Recognition risk:** Digital tests may overstate performance on real printed and photographed sheets.
- **Scoring risk:** Incorrect or silently changed answers, keys, or score calculations.
- **Data integrity risk:** Loss or corruption of local exam definitions, results, or exports.
- **Scope risk:** Long-term Zedeco features distract from making Zedu dependable.
- **Governance risk:** AI agents treat recommendations as authorization.
- **Evidence risk:** Work marked complete without the required acceptance evidence.
- **Documentation risk:** Conflicting status records mislead future agents.
- **Privacy risk:** Real student/institutional data enters test corpora or external AI services without approval.
- **Dependency risk:** Unnecessary, incompatible, unmaintained, or restrictive libraries.
- **Usability risk:** Technically correct services are not connected to an understandable working UI.
- **Over-automation risk:** AI interpretations are presented as facts or trigger consequential actions without human review.
- **Continuity risk:** A new AI session loses important decisions or relies on an obsolete summary.

For each material risk, record likelihood, impact, mitigation, owner, evidence, and status. Keep the register actionable rather than creating paperwork without a decision or mitigation.

---

## 15. Definition of Done

A work item is complete only when all applicable conditions below are satisfied:

- [ ] The user problem and approved scope are clear.
- [ ] The change supports a current Zedu goal or an explicitly approved Zedeco capability.
- [ ] Acceptance criteria are objective and satisfied by evidence.
- [ ] Relevant tests pass, and actual output is recorded.
- [ ] Relevant regression and negative paths are checked.
- [ ] Required UI, integration, real-device, or physical tests have been performed—or explicitly marked not run/blocked.
- [ ] No unrelated changes were introduced, or they are separately identified and approved.
- [ ] Existing local changes and data remain preserved.
- [ ] Relevant documentation and status records agree with the evidence.
- [ ] Limitations and residual risks are disclosed.
- [ ] QA review is complete for the risk level.
- [ ] Master Mind review is complete for the strategic/architectural impact.
- [ ] Owner acceptance is recorded where required.
- [ ] Commit/push/release is performed only if explicitly authorized.

A failed criterion means the task is failed, blocked, or partially complete—not complete. An exception must be explicit and owner-approved.

---

## 16. Standard Implementation Task Brief

Use this template for each new module/task. Keep it short enough to be practical.

### Task ID and title
- **User problem:**
- **Why now:**
- **Zedu module / Zedeco objective:**
- **Current evidence and baseline:**
- **Approved scope:**
- **Explicit non-goals:**
- **Dependencies/blockers:**
- **Files/modules expected to change (if known):**
- **Acceptance criteria:**
- **Tests and evidence required:**
- **Privacy/data considerations:**
- **Risks and rollback/recovery:**
- **Required reviews:** Implementation / QA / Master Mind / Architect / Educational Assessment
- **Owner decision required:** Yes/No; specify what
- **Authorization status:** Proposed / Approved / In progress / Ready for review / Accepted / Blocked / Deferred

### Implementation AI instruction

> Inspect the current repository state and relevant project records first. Preserve all existing modifications and untracked files. Implement only the approved scope. Do not commit, push, release, reset, clean, overwrite unrelated work, introduce a new dependency, change privacy posture, or advance a phase without explicit authorization. Run the specified tests and report exact results, failures, skipped checks, files changed, remaining risks, and git status. If requirements or acceptance criteria are ambiguous, stop and ask rather than guessing.

### QA AI instruction

> Independently evaluate the approved acceptance criteria against the diff and actual evidence. Do not rely on the implementation summary alone. Check relevant negative paths, regression risks, data integrity, UI integration, and whether each test actually covers the claimed behaviour. Classify each criterion as PASS, FAIL, NOT RUN, or BLOCKED. State what is not proven and whether the change should be accepted.

### Master Mind review instruction

> Evaluate whether the proposed or completed work solves the intended user problem, respects the approved scope and decisions, fits the current architecture, preserves the local-first and data-integrity principles, and moves Zedu toward maturity without prematurely expanding Zedeco. Challenge assumptions, inspect evidence, identify missing acceptance proof, and recommend one next action. Do not interpret your recommendation as implementation authorization.

---

## 17. Session Continuity and Handover

At the end of a substantial session, the implementation AI should provide a handover summary with:
- Current branch/commit and git status.
- Task attempted and its authorization.
- Files changed and why.
- Commands/tests run and exact results.
- Acceptance criteria status.
- Decisions made and their record IDs.
- Unresolved questions, blockers, and risks.
- Any owner approval still needed.
- One recommended next task.

The Master Mind should review the handover and update the strategic recommendation only from evidence supplied. Do not assume access to the live repository between sessions.

Use the repository's established source-of-truth files and formats. Avoid creating duplicate governance files that drift apart. This master plan should be linked from the existing project documentation only after the owner approves its adoption and chooses the appropriate repository location.

---

## 18. What This Plan Means in Practice

1. **Zedeco is the compass.** It keeps the educational mission and future ecosystem visible.
2. **Zedu is the workbench.** It is the current product we make dependable.
3. **The Master Mind is the intellectual software engineer.** It coordinates the big picture, requirements, architecture, risks, evidence, and priorities.
4. **Implementation AI builds the approved slice.** It does not choose the mission or expand scope by itself.
5. **QA independently tests the claims.** It checks what is proven, not what sounds convincing.
6. **Specialist AIs advise within their domain.** They do not override project authority.
7. **The owner decides.** Material scope, risk, privacy, phase, and release decisions remain with the owner.
8. **We proceed module by module.** Every task must be small enough to understand, test, review, and recover.
9. **Evidence controls progress.** We do not declare maturity by counting features or green unit tests alone.
10. **The next task is selected after the current state is verified.** This plan is a disciplined route, not a reason to skip the audit or ignore a blocker.

## 19. Adoption and First Action

This document is a proposed master plan. The first action should be to have the current project AI compare it with the live repository's authoritative plans, `DECISIONS.md`, `PROGRESS.md`, `Work_Log.md`, relevant phase plans, and the completed historical audit.

That comparison should identify:
- Compatible provisions that can be adopted as-is.
- Conflicts with existing approved decisions.
- Missing owner decisions.
- Existing files that should remain authoritative.
- The safest repository location and minimal linking changes, if adoption is approved.

Do not replace or reorganize existing governance files automatically. First present the reconciliation and proposed adoption changes to the owner.

**Guiding rule:** *Mature the working product in front of us, while keeping every decision aligned with the educational ecosystem we intend to build.*
