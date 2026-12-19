# ZEDU MATURITY PROGRAMME — IMPLEMENTATION WORK PLAN
## Master Execution Brief for the Implementation AI

**Repository:** `onlinezubair2/zedu`  
**Local root:** `D:\REA cloned apps\evalBee v2`  
**Baseline reported by Stage 1.2:** `main` at `2f9fa2010f84fba179e16e1286ddcd05e22782c6`  
**Product relationship:** Zedeco is the broader project; Zedu is one functional component intended to integrate into Zedeco later.  
**Current objective:** Mature Zedu into a dependable, polished, locally operable examination-management and OMR application without breaking accepted functionality or inventing requirements outside the repository and owner-approved direction.

**Authority of this document:** Proposed execution plan for owner review. It does not itself authorize code changes, status changes, commits, pushes, releases, or changes to accepted specifications. Obtain explicit owner authorization for each implementation stage.

---

## 1. Instructions to the Implementation AI

You are working inside the existing `onlinezubair2/zedu` repository. Your task is to improve and mature the existing Zedu application, not to rebuild it, rename it, replace its architecture, or create a parallel implementation.

### 1.1 Mandatory source-of-truth hierarchy

Use the repository's own terminology, IDs, constants, schemas, routes, stores, file paths, and acceptance criteria.

1. `DECISIONS.md` — accepted architectural and scope decisions.
2. `plan/` — programme and technical specifications. The repository states that `plan/` wins for specification when documents disagree.
3. `PROGRESS.md` — current work-item and programme status. It is the single source of truth for status, but do not treat a `done` board label as proof of formal acceptance.
4. Phase plans and their acceptance checklists:
   - `04-phase-0-foundation.md`
   - `05-phase-1-core-grading.md`
   - `06-phase-2-sheet-recognition.md`
   - `07-phase-3-robustness.md`
   - `08-phase-4-institutional.md`
   - `09-phase-5-reach-ml.md`
   - `14-exam-platform-v3-integration-plan.md`
5. `README.md`, `docs/CHECKS.md`, `docs/limitations.md`, `Work_Log.md`, `PROJECT_AUDIT_STAGE0.md`, `DOC-RECON-01_AUDIT.md`, and the Stage 1.2 owner report supplied with this task.
6. Existing source code and tests are the implementation evidence. Do not infer behaviour from documentation alone.

If two sources conflict, report the exact conflict and the controlling source. Do not silently reconcile, rewrite history, or invent a new decision.

### 1.2 Preserve existing identifiers and contracts

Do not rename or casually alter:

- Work-item IDs: `P0.1`–`P5.6`, `S11B`, `S17`, `G0`, `I0.1`–`I0.3`, `S1`, `Q1.1`–`Q1.4`, `G1.1`–`G1.7`, `B1`, `U-1`–`U-4`, `R-1`–`R-4`, and existing test/decision IDs.
- Stores: `EvalBeeClone` and `EvalBeeRecords`.
- Existing database schemas, migrations, and record contracts unless a specific approved migration is required.
- Existing route names, service names, view names, exported function names, constants, and test-runner conventions.
- `ADM` as the current sheet family. Do not revive retired `EVB` sheet designs or `Set number A-D`.
- Answer-key contract `set,QNo,answer,testId` and exam-level negative-marking configuration.
- `EXAM_GENERATION_ALGORITHM_VERSION='zedu-exam-generation-v1'`, `DEFAULT_GUARDS`, `DEFAULT_NEGATIVE_MARK=0.25`, `DEMO_MANIFEST_SETTING='demo:zedu:manifest'`, and other existing constants. Change a value only through its governing specification and an explicit decision record.
- The local-first, browser-based, no-server/no-account/no-cloud release boundary in `D-070`.

Do not introduce a new framework, backend, cloud dependency, database, authentication provider, or AI service merely because it appears convenient.

### 1.3 Non-negotiable engineering rules

- Read `PROGRESS.md`, `DECISIONS.md`, the relevant phase specification, `README.md`, and `docs/limitations.md` at the start of each stage.
- Inspect the actual code and tests before proposing a change.
- Make the smallest safe change that satisfies an accepted requirement.
- Preserve backward compatibility for existing saved data, generated sheets, QR payloads, answer keys, and examination records.
- Add or update regression tests for every changed behaviour.
- Use the repository's existing self-test runner (`npm test`) and existing scripts. Do not substitute Vitest for the established project test workflow.
- Do not claim a test passed unless you actually ran it and have the output.
- Do not claim physical-sheet, real-device, security, offline, or multi-institution verification from synthetic tests.
- Do not collect real student photographs or personal data into the repository until the P2.10 storage/privacy procedure has been resolved and approved.
- Do not add student-identifiable data, credentials, secrets, or private institution records to commits, logs, fixtures, or public repository paths.
- Do not change a status to `done` until every applicable acceptance criterion is objectively met.
- Do not shrink recorded test-suite or assertion counts.
- Append to `Work_Log.md`; do not delete or rewrite historical entries.
- Add a `DECISIONS.md` record for architectural choices, changed specifications, calibrated parameters, or accepted deviations.
- Update `PROGRESS.md` only from verified evidence and in accordance with its Update Protocol.
- Keep implementation, verification, acceptance, and release claims distinct.

---

## 2. Starting Conditions and Baseline Verification

Before any code change:

1. Confirm the local repository root is `D:\REA cloned apps\evalBee v2`.
2. Confirm branch `main`, HEAD `2f9fa2010f84fba179e16e1286ddcd05e22782c6`, and tracking branch `origin/main` at the same SHA. If the checkout differs, stop and report the actual state; do not reset, pull, fetch, rebase, stash, clean, or checkout.
3. Confirm there are no staged or modified tracked files. Preserve all untracked and ignored material, including:
   - `SESSION-2026-12-08.md`
   - `Worked exam files/`
   - `zedeco-review-*`
   - `.audit-output/`
   - `node_modules/`
   - `dist/`
   - `tmp-adm*`
   - credential/temp files and other ignored local artefacts.
4. Confirm the Stage 1.2 report is present as an owner-supplied, untracked local file:
   `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`
   Do not stage or commit it unless explicitly authorized.
5. Run no destructive Git commands. Do not commit or push.
6. Record the observed state in the implementation session report.

If any baseline condition is not met, pause implementation and request owner direction. Never attempt to make the working tree match the reported baseline by discarding files.

---

## 3. Execution Strategy — Fastest Safe Route to a Mature Zedu

Work in the following order. The order is intentional: remove uncertainty and release-blocking risk before polishing or adding new features.

### STAGE A — Requirements and Evidence Reconciliation
**Priority:** Immediate  
**Type:** Repository/documentation audit; no application feature work  
**Primary references:** `PROJECT_AUDIT_STAGE0.md`, `DOC-RECON-01_AUDIT.md`, `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`, `PROGRESS.md`, `DECISIONS.md`, `plan/`, phase plans.

#### Tasks

1. Read the Stage 1.2 report completely and compare it with the current repository at the stated baseline.
2. Build a requirements/evidence register with one row per open item. Use the existing IDs and references; do not create replacement IDs.
3. Reconcile these known issues without silently changing status:
   - `P4.3`: board says `done`, checklist is unticked, and user-facing manifest download, Web Share, and relay wiring were not established by the audit.
   - Phase 2 and Phase 3: board rows show substantial completion while acceptance checklists remain largely unticked.
   - `P0.8`: board says `not started`, while an older note reportedly claimed completion; reproducible evidence was not found.
   - `P2.10`: physical corpus has not been formally collected/adjudicated; the current procedure and gate implementation do not enforce the full `06 §6.10` specification.
   - `P3.5`: remains `in progress` and depends on `P2.10`.
   - `M0`–`M5`: all formal milestone checkboxes remain unchecked.
   - Sprint tracker stale rows: identify and report only; do not rewrite historical sprint entries.
   - `P4.5`: preserve owner acceptance of the connected-stage scope. Do not reopen the accepted scope or add exam-bound packs/batch-PDF/delivery unless newly approved.
4. Compare the Stage 1.2 report with `PROGRESS.md` and the actual local tree. The report says the Stage 1.2 file is untracked; preserve that state.
5. Create a concise, evidence-linked discrepancy register. Each finding must state:
   - Existing ID/reference.
   - Specification source and exact section.
   - Code/test/document evidence.
   - Current recorded status.
   - What remains unverified.
   - Decision or owner input required.
6. Keep B5/B6 pending. Do not invent contributor errors, missed requirements, or owner answers.
7. Keep the Zedu-to-Zedeco integration boundary pending until the broader Zedeco Master Plan is supplied and reviewed.

#### Stage A deliverables

- A repository-only requirements/evidence reconciliation report.
- A ranked list of implementation-ready tasks versus tasks blocked by owner/Master Mind decisions.
- A list of exact conflicts requiring approval.
- No code changes, no status changes, no commits.

#### Stage A exit gate

The owner reviews the reconciliation report and explicitly authorizes Stage B. Do not proceed automatically.

---

### STAGE B — Release-Critical Recognition Validation
**Priority:** Highest application-quality priority  
**Primary references:** `06-phase-2-sheet-recognition.md` §6.4–§6.10; `07-phase-3-robustness.md` §7.1–§7.6; `plan/appendix-a-parameter-reference.md`; `DECISIONS.md` (`D-028` and related recognition decisions); `tests/corpus/P2.10_PROCEDURE.md`; `tests/corpus/corpus-gate.mjs`.

#### B1. Resolve `P0.8` — Real-device recognition spike

- Reconstruct the exact `04 §4.8` requirements and the older completion claim.
- Search repository history and logs for reproducible evidence before asking the owner to repeat work.
- If evidence is absent, present the owner with the exact `P0.8` procedure and required outputs.
- Keep `P0.8` as `not started` until the spike is actually performed and measured, or until an authorized decision explicitly waives it.
- Capture iOS Safari and Android Chrome behaviour, orientation handling, marker detection, reprojection residuals, bubble-decision accuracy, and the package/licence scan exactly as specified in `04 §4.8`.
- Store only non-sensitive test artefacts in the approved location.

#### B2. Correct the `P2.10` procedure/gate mismatch before collecting data

The current `tests/corpus/P2.10_PROCEDURE.md` describes a smaller minimum corpus and directs captures into `tests/corpus/images/`. The Stage 1.2 report identifies that this conflicts with `06 §6.10` and `D-028`.

Before any real photographs are collected:

1. Compare `06 §6.10`, `D-028`, `13-review-remediation.md` §13.4, `tests/corpus/P2.10_PROCEDURE.md`, `tests/corpus/corpus-gate.mjs`, and `.gitignore`.
2. Propose a safe storage design outside the repository checkout for owner-controlled physical photographs and truth labels.
3. Ensure no student names, roll numbers, faces, metadata, or other identifying information are included in committed or public artefacts.
4. Redesign the gate so it cannot report a meaningful P2.10 pass from one image or a small incomplete sample.
5. Enforce the actual corpus dimensions and evidence required by `06 §6.10`: 40 core photographs plus 20 degraded photographs, the specified participant/device/lighting/instrument coverage, independent double labelling, third-person adjudication, and a SHA-256 manifest with required capture/labelling metadata.
6. Make missing metadata, missing labels, insufficient category coverage, and missing adjudication produce `UNVERIFIED` or `FAIL`, never `PASS`.
7. Add tests for empty, incomplete, malformed, duplicated, mislabelled, and complete corpus manifests.
8. Only after the revised procedure and storage controls are approved may the owner collect the corpus.

Do not weaken `06 §6.10` to match the current script. Do not collect real student data under the current weaker procedure.

#### B3. Complete `P2.10` measurement and calibration

- Run `npm run corpus-gate` only after the approved corpus is complete and safely available.
- Report clean/degraded cohorts separately.
- Measure per-mark accuracy, silent-error rate among auto-accepted marks, and review-route rate.
- Verify all target thresholds in the controlling specification and `D-028`.
- Record every calibrated value in `plan/appendix-a-parameter-reference.md` and its rationale in `DECISIONS.md`.
- Preserve the existing recognition and sheet contracts unless an approved decision changes them.

#### B4. Close `P3.5` only after its dependencies pass

- Run the robustness harness and calibration against the accepted physical corpus.
- Keep synthetic results separate from physical results.
- Verify that ambiguous reads are routed to review rather than silently accepted.
- Verify that older printed ADM sheets still decode where required by the existing compatibility specification.
- Complete `07 §7.5` acceptance criteria and the v1.0 gate.
- Do not mark `P3.5` or M3 passed before every required criterion is measured and recorded.

#### Stage B exit gate

`P0.8` is evidenced or formally waived; `P2.10` passes its controlling specification; `P3.5` passes its release gate; the owner accepts the evidence. If an owner-only physical action is pending, report the exact action and stop at that dependency.

---

### STAGE C — Close Existing Product and Institutional Gaps
**Priority:** High  
**Primary references:** `05-phase-1-core-grading.md`; `08-phase-4-institutional.md`; `14-exam-platform-v3-integration-plan.md`; `DECISIONS.md`; `PROGRESS.md`.

#### C1. Reconcile `P4.3` Student Result Delivery

- Inspect the actual user journey from a completed examination result to a student receiving the result.
- Trace existing manifest/HTML services, `src/services/delivery.js`, `tests/delivery-selftest.js`, and `src/views/results/results-list-view.js`.
- Compare each behaviour with `08 §8.3` and the applicable decision record, including `D-033`.
- Identify separately what is implemented, tested, exposed in the UI, and formally accepted.
- Implement only the missing behaviour that remains part of the accepted specification.
- Add end-to-end tests for the real user-facing route, not just service-level tests.
- If the feature is deferred or removed, obtain an owner decision and record it; do not quietly change the board or checklist.

#### C2. Complete Phase 2 and Phase 3 acceptance records

- For each `P2.1`–`P2.9` and `P3.1`–`P3.4` item, map every checkbox to an existing test, measured result, or manual verification record.
- Run the relevant checks where safe and available.
- Tick only objectively satisfied criteria.
- Leave unsupported criteria open and state the evidence needed.
- Do not mark an entire phase accepted just because individual board rows say `done`.

#### C3. Review P4 institutional workflows without expanding accepted scope

Preserve:
- `P4.1` multi-page PDF batch ingestion.
- `P4.2` reusable annual OMR sheet stock, as revised by `D-083`.
- `P4.4` SIS gradebook CSV export, including the matching and formula guard requirements in `D-084`.
- `P4.5` accepted connected-stage flow: answer-key save → Quick Scan/review → promote → native examination results → `P4.4` SIS CSV.

Do not add the previously excluded exam-bound per-student pack, exam-bound batch PDF, or a distinct delivery/processing state without a new owner decision. Preserve the accepted limitation that original in-memory Quick Scan sessions do not survive reload where attachment-only recovery is the accepted path.

#### Stage C exit gate

The owner has an evidence-based view of `P4.3`, Phase 2/3 acceptance, and institutional workflow boundaries. All changes have regression coverage and documented decisions where needed.

---

### STAGE D — Product Quality and User Experience Maturity
**Priority:** High, after release-critical recognition work is safe  
**Primary references:** `README.md`; `04-phase-0-foundation.md`; `05-phase-1-core-grading.md`; `08-phase-4-institutional.md`; `14-exam-platform-v3-integration-plan.md`; `docs/limitations.md`.

This stage improves the existing product without inventing new product scope.

#### D1. Full teacher journey audit

Walk through the real application, using the existing routes and data contracts:

1. First launch and local setup.
2. Institution, class, student register and enrolment.
3. Examination creation and metadata.
4. Answer-key creation and validation.
5. ADM sheet generation, download and print.
6. Quick Scan / PDF intake / batch scan.
7. Recognition confidence and Review Queue.
8. Correction and final scoring.
9. Ranking, item analysis and reports.
10. PDF, Excel, JSON, ZIP, CSV and SIS export where already specified.
11. Backup, restore and recovery.

For each step, record broken links, confusing labels, missing feedback, inaccessible controls, validation gaps, data-loss risks, and inconsistent empty/error/loading states.

#### D2. Institutional journey audit

Test existing local institution, membership, role, class, assignment, exam, result, and export workflows. Clearly distinguish service/UI role checks from actual security boundaries. Do not describe the application as secure multi-user or multi-tenant SaaS.

#### D3. UX implementation rules

- Reuse the current visual system and component patterns.
- Prefer clear, consistent terminology over adding new terminology.
- Keep destructive actions explicit and recoverable.
- Provide helpful empty, loading, success, warning, and error states.
- Make validation errors actionable.
- Keep keyboard navigation, focus visibility, responsive layouts, and print layouts usable.
- Do not redesign business logic as part of a visual-only change.
- Add browser-level checks for important user journeys and regression tests for changed services.

#### D4. Data integrity, backup and recovery

Audit the existing `EvalBeeClone` and `EvalBeeRecords` stores, migration runner, snapshots, backup/restore, atomic save, and recovery paths.

Verify:
- No silent overwrite or partial save.
- Existing migrations remain safe for existing users.
- Backup files are complete, identifiable, and restorable.
- Restore errors are explicit and do not corrupt current data.
- Cross-store workflows have clear failure/retry behaviour.
- Demo data can be safely loaded and removed using the existing manifest contract.
- Real data and demo data remain distinguishable.

Do not introduce cloud backup or server sync under the current local-only boundary.

#### D5. Offline and installability

Audit PWA behaviour against `04 §4.6`, `D-031`, and `docs/limitations.md`. Separate:
- browser-online operation,
- offline operation after first load,
- offline reload,
- local database availability,
- service-worker update behaviour,
- installability on supported browsers/devices.

Do not claim full offline reliability until the required real-device checks pass.

#### Stage D exit gate

The main teacher and institution workflows have documented end-to-end verification, critical defects are fixed, and the owner accepts the user-facing result.

---

### STAGE E — Formal Release Readiness and v1.0
**Priority:** Required before claiming a dependable release  
**Primary references:** `07 §7.5`, `10-roadmap-milestones.md`, `README.md` §5, `PROGRESS.md`, `docs/CHECKS.md`, `docs/limitations.md`.

1. Re-run the complete repository verification gate:
   - `npm test`
   - `npm run check`
   - `npm run lint`
   - `npm run build`
   - `npm run verify`
   - `npm run check-licenses`
   - `npm run check-sheet-print`
   - `npm run validate-adm`
   - relevant existing browser/UI verification scripts
   - `npm run corpus-gate` only when the approved physical corpus is present.
2. Run the checks in the order and environment required by the repository. Record exact command output and environment.
3. Confirm no existing suite/assertion count has been reduced.
4. Confirm generated ADM sheets, QR payloads, answer-key compatibility, deterministic exam generation, reports, exports, and database migrations remain compatible.
5. Confirm `docs/limitations.md` accurately describes verified and unverified capabilities.
6. Reconcile `M0`–`M5` against their actual acceptance criteria. A milestone passes only when all criteria are evidenced and accepted.
7. Prepare a release candidate report: scope, known limitations, test results, physical validation evidence, supported workflows, backup instructions, and rollback/recovery guidance.
8. Obtain explicit owner approval before tagging, releasing, publishing, or claiming `v1.0`.

No release may claim secure multi-institution tenancy, complete physical OMR validation, or full offline reliability unless those properties have been independently verified against an approved specification.

---

## 4. Deferred Work — Do Not Start Automatically

The following items are not part of the immediate maturity path unless the owner/Master Mind explicitly approves them:

- `P5.1` full i18n pass (English + Hindi).
- `P5.2` extended multi-page sheets beyond 200 questions.
- `P5.3` 1D barcode sheet IDs.
- `P5.4` three-class CNN for ambiguous review crops.
- `P5.5` handwritten numeric ICR.
- `P5.6` view test sweep and coverage report.
- `S17` programme buffer.
- `Q1.3` AI generation/tagging; currently deferred and requires an approved backend/architecture decision.
- Secure multi-user or multi-tenant/server-backed operation.
- Full Zedu-to-Zedeco integration implementation.
- External education dataset import.
- Full institutional exam-bound pack, batch-PDF, and distinct delivery/processing workflow outside accepted `P4.5` scope.

Do not start Phase 5 merely because earlier phases are more complete. Do not add AI features before reliability, privacy, data integrity, and the product boundary are settled.

---

## 5. Three-Level Product Maturity — Report Honestly

Use the Stage 1.2 capability matrix as the baseline and update it only with evidence.

### Level 1 — Individual teacher

Target: dependable standalone use for a teacher managing classes, examinations, answer keys, sheets, scanning, grading, review, analytics, reports, and backup.

### Level 2 — HOD / Principal / Institution

Target: dependable local institutional workflows using existing institution, membership, role, class, assignment, exam, result, annual stock, and SIS export capabilities.

Important: current local role records and service/UI checks do not constitute a secure server-enforced authorization boundary.

### Level 3 — Multiple institutions

Target: not yet specified sufficiently for implementation. The owner must clarify whether this means multiple local institution records, separate installations/devices, or secure server-backed tenancy. Do not implement or advertise cross-institution isolation until the Zedeco Master Plan and owner decision define it.

---

## 6. Session Protocol for Every Implementation AI Session

At the start:

1. Read the current `PROGRESS.md` snapshot and relevant work-item row.
2. Read the controlling phase-plan section and relevant `DECISIONS.md` entries.
3. Check the working tree and preserve all existing untracked/ignored files.
4. State the one work item being addressed and its acceptance criteria.

During work:

1. Work on one bounded task at a time.
2. Do not mix unrelated refactors with a bug fix.
3. Add regression tests before or alongside the implementation.
4. Stop and report if a specification conflict or unapproved architectural choice appears.

Before ending:

1. Run the applicable tests and record exact results.
2. Update the acceptance checklist only for criteria objectively met.
3. Update `PROGRESS.md` according to its existing Update Protocol.
4. Append a dated entry to `Work_Log.md`; never rewrite history.
5. Update `DECISIONS.md` if a decision, parameter calibration, or deviation occurred.
6. Update `plan/appendix-a-parameter-reference.md` if a parameter was calibrated.
7. Update `docs/CHECKS.md` only from actual command output.
8. State what remains open, what is blocked, and the next smallest unblocked task.
9. Do not commit or push unless separately authorized.

The human runs commands where `PROGRESS.md` requires human-supplied command results. Never fabricate command output or infer that a command passed.

---

## 7. Required Reporting Format to the Owner

Keep owner-facing commentary brief and non-technical. Put technical detail in Markdown files.

For each stage, produce a report with:

| Field | Required content |
|---|---|
| Stage | Exact stage name |
| Work item(s) | Existing repository IDs |
| Files inspected | Exact paths |
| Files changed | Exact paths; `None` if read-only |
| Behaviour improved | Plain-language description |
| Tests run | Exact commands and actual results |
| Manual checks | Device/browser/workflow and observed result |
| Acceptance | Met / partially met / not met, with evidence |
| Risks or blockers | Exact issue and owner action needed |
| Status recommendation | Proposed only; do not change without authority |
| Next task | One smallest unblocked task |

Every statement must be classified as one of:
- `REPOSITORY-VERIFIED`
- `TEST-VERIFIED`
- `BROWSER-VERIFIED`
- `PHYSICAL-VERIFIED`
- `OWNER-CONFIRMED`
- `PROPOSED`
- `NOT VERIFIED`
- `OWNER / MASTER MIND DECISION REQUIRED`

---

## 8. Immediate Next Assignment

**Do not begin feature coding yet.**

The next assignment is **STAGE A — Requirements and Evidence Reconciliation**.

The implementation AI must:

1. Read the Stage 1.2 owner report and the repository documents listed in §1.1.
2. Verify the reported baseline and current working tree without changing either.
3. Produce the requirements/evidence register and ranked implementation queue.
4. Explicitly identify which tasks can proceed under existing approved specifications and which require owner/Master Mind decisions.
5. Recommend the first bounded implementation task only after the reconciliation is complete.
6. Wait for explicit owner approval before modifying source code, acceptance status, or programme status.

**Expected first implementation priorities after Stage A approval:**

1. Resolve the `P2.10` procedure, privacy/storage, and gate-enforcement mismatch against `06 §6.10` and `D-028`.
2. Complete `P0.8` real-device evidence or obtain an explicit waiver.
3. Execute the approved `P2.10` physical corpus and close `P3.5` against its real-sheet release gate.
4. Reconcile and complete `P4.3` only to the extent required by `08 §8.3` and accepted decisions.
5. Complete Phase 2/3 acceptance evidence and the end-to-end product-quality audit.
6. Pass formal milestone and release gates before claiming v1.0.

This order prioritizes correctness, privacy, data integrity, and real-world OMR reliability over adding more features.

---

## 9. Explicit Stop Conditions

Stop and ask the owner when:

- The local HEAD or working tree differs from the reported baseline.
- An existing untracked or ignored file may be overwritten or deleted.
- `plan/`, `DECISIONS.md`, `PROGRESS.md`, a phase plan, and code disagree in a way that changes scope or acceptance.
- A change would alter a database schema, migration, stored-data contract, sheet format, QR payload, answer-key format, scoring rule, or generation algorithm.
- Real student data or physical captures are required but approved privacy/storage controls are absent.
- The work requires a backend, cloud service, account system, AI provider, or multi-tenant security model.
- The Zedeco Master Plan is needed to define scope or integration.
- A proposed task would reopen the accepted `P4.5` scope or add deferred work.
- A release, commit, push, tag, or publication is being considered.

**Final instruction:** Make Zedu mature by closing real reliability and acceptance gaps in the existing product. Do not equate more features with maturity. Preserve the repository's established architecture and identifiers, prove each improvement with the appropriate evidence, and never claim more than has actually been verified.
