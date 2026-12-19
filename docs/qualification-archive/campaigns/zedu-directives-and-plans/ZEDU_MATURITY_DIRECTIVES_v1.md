# Zedu --- Master Mind Maturity Assessment and Next Directions

**Document:** ZEDU_MATURITY_DIRECTIVES_v1.md\
**Prepared:** 12 December 2026\
**Repository:**
[onlinezubair2/zedu](https://github.com/onlinezubair2/zedu)\
**Reviewed branch:** `main`\
**Reviewed commit:** `2f9fa2010f84fba179e16e1286ddcd05e22782c6`\
**Strategic reference:** `Project_Zedeco_Master_Plan_v1.md`\
**Decision status:** Master Mind recommendation; implementation is not
authorized by this document.

------------------------------------------------------------------------

## 1. Executive decision

**Zedu is a substantial, functioning software project, but it is not yet
a complete or fully mature product.**

It has a broad implemented feature surface and meaningful automated
verification. The repository contains modules for student/class
registration, exam creation, question and answer-key handling, OMR sheet
generation, scanning, recognition, review, scoring, analytics, reports,
exports, and institutional workflows.

However, important product claims remain unproven at the level that
matters in real use. In particular, synthetic recognition tests cannot
replace physical print/fill/photograph validation. A connected
institutional workflow accepted within a limited scope is not equivalent
to a complete institutional workflow. In addition, the project records
contain status/checklist conflicts that must be resolved transparently.

**My decision: continue maturing Zedu module by module. Do not call it
complete, do not begin a broad rewrite, and do not start Phase 5 feature
development yet.**

The immediate priority is not adding features. It is to establish a
trustworthy, evidence-based maturity picture, close the real-world
validation gates, and then strengthen each existing module according to
its actual risk and user value.

## 2. What was inspected and what was not

### 2.1 Directly inspected on GitHub

-   Repository metadata and default branch.
-   Latest commit history.
-   Complete recursive repository tree (375 entries; tree response was
    not truncated).
-   `PROJECT_AUDIT_STAGE0.md`.
-   `DOC-RECON-01_AUDIT.md`.
-   `AUDIT_BRIEF.md`.
-   `PROGRESS.md` current status snapshot and work-item summary.
-   `package.json`.
-   `docs/CHECKS.md`.
-   `docs/limitations.md`.
-   Phase specifications for foundation, core grading, recognition,
    robustness, institutional work, and Phase 5.
-   `tests/corpus/P2.10_PROCEDURE.md`.
-   `tests/corpus/PHYSICAL_VALIDATION_STEPS.md`.
-   `docs/phase5-dataset-assessment.md`.
-   Architecture, roadmap, success metrics, and review-remediation
    records.

### 2.2 Evidence boundary

This was a repository-level strategic and documentary audit, not a
line-by-line code audit of all 131 application modules. GitHub access
does not expose the user's current local working tree, uncommitted
changes, physical devices, printers, or actual classroom usage.

Therefore: - Repository structure and inspected document contents are
direct observations. - Status claims in project records are reported
project evidence, not fresh local test execution by this reviewer. - A
module's presence and its test file do not, by themselves, prove its
full real-world maturity. - Any unknown implementation detail must be
verified by the implementation/QA agents before it is called a defect or
accepted.

## 3. Repository baseline observed

  ----------------------------------------------------------------------------------------------
  Item                                Observed result
  ----------------------------------- ----------------------------------------------------------
  Repository                          `onlinezubair2/zedu`

  Default branch                      `main`

  Reviewed HEAD                       `2f9fa2010f84fba179e16e1286ddcd05e22782c6`

  Latest commit subject               `feat: finalize post-acceptance work and audit baseline`

  Latest commit date                  11 December 2026 (GitHub repository push observed 12
                                      December)

  Repository tree                     375 entries; recursive listing complete

  Application modules                 131 reported by project checks

  Main technology                     Vanilla JavaScript ES modules, Vite, IndexedDB,
                                      browser-based local-first application

  Automated checks recorded in        84 self-test suites / 4,233 assertions; lint clean; 131
  project docs                        modules checked; build green

  Physical validation                 Not demonstrated as complete

  Real-device validation              Not demonstrated as complete

  Formal milestones                   M0--M5 remain unchecked in the recorded progress snapshot

  Releases                            None recorded as shipped
  ----------------------------------------------------------------------------------------------

The latest commit is newer than the HEAD recorded in the Stage 0 audit.
Reconcile the audit's recorded baseline against the current local
checkout before acting on it.

## 4. Module-by-module maturity judgement

The ratings below are **maturity classifications**, not claims that
every module has a known code defect.

-   **Implemented / test-supported:** functionality and relevant
    automated evidence are recorded.
-   **Limited acceptance:** a defined subset is accepted; broader
    workflow remains outside that acceptance.
-   **Evidence-blocked:** cannot be called mature until a real-world or
    dependent validation gate is met.
-   **Document-conflicted:** implementation/status claims and acceptance
    records disagree.
-   **Deferred by design:** intentionally not approved for current
    implementation.
-   **Needs code-level audit:** repository structure exists, but the
    present review did not inspect enough implementation detail to
    certify it.

  -------------------------------------------------------------------------------------------------------
  Product area / module   Current judgement     Why                       Required maturity action
  ----------------------- --------------------- ------------------------- -------------------------------
  App shell, routing,     Implemented /         Core application          Audit route failure handling,
  navigation, settings,   test-supported; needs structure, Vite build,    offline reload, update
  PWA/offline foundation  code-level audit      service-worker            lifecycle, accessibility,
                                                generation,               browser compatibility, storage
                                                installability checks and permission/quota behaviour.
                                                view tests exist.         

  Student, class, subject Implemented /         Registration views,       Validate import errors,
  and academic            test-supported; needs IndexedDB services,       duplicate identity handling,
  registration            workflow audit        import flows, Pharm.D.    enrolment changes,
                                                seed and class-aware exam class/subject consistency,
                                                selection are present.    backup/restore and real teacher
                                                                          workflows.

  Exam creation and exam  Implemented /         Exam forms, question      Test complete
  management              test-supported; needs imports, class-aware      create/edit/duplicate/archive
                          edge-case audit       selection,                lifecycle, invalid input,
                                                assignment-prefill        legacy IDs, class changes, key
                                                corrections and exam      versioning and recovery after
                                                routes exist.             interrupted writes.

  Question import,        Implemented /         Import, DOCX handling,    Independently test malformed
  question review and     test-supported; needs templates, question       DOCX/CSV, Unicode, duplicate
  question bank           academic QA           review and question-bank  questions, option integrity,
                                                tests are present.        multi-answer rules, ambiguity,
                                                                          fairness and human approval
                                                                          boundaries.

  Answer-key library and  Implemented /         Key editor,               Add adversarial tests for wrong
  key selection           test-supported; high  import/library/template   exam/key association, key
                          consequence           services and tests exist. revisions, missing/duplicate
                                                Errors here directly      question IDs, multi-set keys
                                                corrupt grading.          and auditability.

  OMR sheet design and    Implemented /         Sheet geometry/rendering, Verify printed dimensions at
  generation              synthetic evidence;   standard presets, ADM     actual size, printer margins,
                          physical evidence     maps, PDF/PNG generation  scaling, marker contrast,
                          incomplete            and print audits exist.   1-up/2-up layouts and old-sheet
                                                                          compatibility using physical
                                                                          prints.

  Image/PDF intake and    Implemented /         PDF intake, capture       Verify iOS Safari and Android
  capture quality gates   test-supported;       gates, QR decode, corner  Chrome capture, EXIF
                          real-device evidence  search and scan routes    orientation, blur, glare,
                          incomplete            exist.                    shadows, skew, crop, low
                                                                          resolution and browser
                                                                          permission failures.

  Fiducial detection,     Evidence-blocked      Synthetic and digital     Complete the approved
  registration and                              fixture tests are         real-device spike and
  homography                                    recorded, but P0.8        independently inspect marker
                                                real-device evidence is   detection, reprojection
                                                unresolved.               residuals, corner loss and
                                                                          capture variation.

  Bubble recognition,     Evidence-blocked for  The pipeline, confidence  Validate with independently
  thresholding and        real-world claims     logic, audit sampling and labelled real print/fill/photo
  confidence routing                            synthetic harness are     captures; report per-mark
                                                substantial. P2.10        accuracy, silent-error rate and
                                                physical corpus is still  review routing separately for
                                                open.                     clean/degraded conditions.

  Scan review,            Implemented /         Review UI, correction     Verify corrections persist, are
  corrections and audit   test-supported        workflows, audit JSON     attributable, survive reload,
  export                                        export and dedicated      never silently change official
                                                tests are present.        records, and can be
                                                                          exported/reconciled without
                                                                          loss.

  Batch scanning and      Implemented /         Quick Scan, bulk          Test large batches,
  Quick Scan              connected-stage       scanning, identity        duplicate/missing pages,
                          evidence              matching, promotion and   interrupted batches, identity
                                                recent connected-stage    collisions, retry/resume,
                                                tests are recorded.       partial failure and data
                                                                          recovery on real devices.

  Scoring, ranking and    Implemented /         Scoring and ranking       Perform independent truth-table
  grade calculation       high-consequence      services plus arithmetic  audit of every scoring rule,
                          audit required        and workflow tests exist. invalid question,
                                                                          bonus/negative mark, tie,
                                                                          percentile, grade boundary and
                                                                          rounding rule. Verify
                                                                          reproducibility.

  Results, analytics and  Implemented /         Result views, topic/item  Check formulas against
  item analysis           test-supported;       analytics, reports and    hand-calculated datasets; label
                          educational           tests exist.              sample-size limitations; avoid
                          validation needed                               presenting weak evidence as
                                                                          reliable student ability or
                                                                          teacher quality.

  Reports, charts,        Implemented /         Export services, chart    Test actual opened files in
  PDF/Excel/CSV exports   improving evidence    generation, pixel checks  target applications, Unicode,
                                                and report-export tests   page breaks, large cohorts,
                                                are recorded.             empty data, chart readability,
                                                                          CSV escaping and round-trip
                                                                          integrity.

  Institutional workflows Limited acceptance;   P4.5 is accepted only for Preserve accepted P4.5
  / SIS export            document-conflicted   connected-stage scope.    boundary. Audit P4.3 and all
                          areas remain          P4.3 board/checklist and  institutional flows against
                                                user-facing delivery      actual UI paths. Do not claim
                                                wiring conflict.          full institutional readiness.

  Backup, restore,        Needs focused         IndexedDB, migration      Prioritize crash/interruption
  migrations and data     code-level audit      runner, backup/import and tests, schema upgrades, corrupt
  integrity                                     two-database              backup rejection, restore
                                                reconciliation are        rollback, quota exhaustion,
                                                architectural             cross-database reconciliation
                                                foundations.              and idempotency.

  Security, privacy and   Needs focused audit   Local-first/no-server     Audit XSS, untrusted imports,
  local-first guarantees                        boundary is documented;   HTML/PDF exports, local data
                                                HTML escaping and         exposure, service-worker cache
                                                authorization modules     contents, authorization
                                                exist.                    assumptions and dependency
                                                                          supply chain.

  Internationalization,   Deferred by design    Phase 5 is not started;   Keep deferred. Do not add these
  multi-page sheets,                            dataset assessment also   features until the foundation
  barcodes, ML/ICR                              says DO NOT IMPORT.       gates pass and each feature has
                                                                          an approved, evidence-based
                                                                          brief.
  -------------------------------------------------------------------------------------------------------

## 5. The five most important maturity blockers

### Blocker 1 --- P0.8 real-device recognition feasibility

The project records do not provide reproducible evidence that the
recognition approach has passed the intended iOS Safari and Android
Chrome capture conditions.

**Direction:** Treat P0.8 as an owner-assisted validation activity.
Confirm the authoritative criteria in the phase plan, use controlled
test sheets and non-personal test data, capture the required conditions,
preserve raw evidence, and record a go/no-go decision. Do not claim
mobile scanning maturity from desktop or synthetic tests.

### Blocker 2 --- P2.10 physical-sheet corpus

The repository's own procedure says the corpus must contain real
printed, filled and photographed sheets. The current public repository
contains a small number of example images, not proof of the required
labelled physical corpus. The Stage 0 audit explicitly says the supplied
worked-exam pack consists of digital renders.

**Direction:** Complete the physical corpus using anonymized test sheets
and independently verified ground truth. Preserve image provenance,
capture conditions, labels, disagreement resolution and dataset version.
Run `npm run corpus-gate` and retain the full output.

### Blocker 3 --- P3.5 dependent robustness validation

P3.5 depends on P2.10. It must not be declared complete just because
synthetic harness results are green or the implementation exists.

**Direction:** Keep P3.5 blocked until the physical corpus gate passes
or an explicit owner-approved alternative is documented. Then run the
full robustness gate against the approved corpus and record
clean/degraded results and silent-error rates.

### Blocker 4 --- Institutional scope and P4.3 discrepancy

P4.5 is accepted for a specific connected-stage workflow. The recorded
progress explicitly says the full institutional workflow remains
partially verified. The Stage 0 audit reports that P4.3 is marked done
on the board while acceptance items remain unticked and user-facing
delivery wiring was not found.

**Direction:** Do not reopen P4.5. Independently inspect P4.3
requirements, UI routes, actual user actions, service wiring, delivery
state, failure handling and acceptance evidence. Classify each item as
implemented, UI-wired, tested, accepted, deferred or not present. Obtain
owner approval before expanding scope.

### Blocker 5 --- Status and decision integrity

The repository contains a Stage 0 audit with pending Stage 1 owner
answers, phase checklist inconsistencies, stale sprint tracking, naming
uncertainty, and milestone checkboxes that remain unchecked.

**Direction:** Complete the historical audit and reconcile status
records from evidence. Do not tick boxes merely to make documents
consistent. Keep historical records intact and add dated clarifications
rather than rewriting history.

## 6. Ordered master programme

This is the recommended order. Only one primary work item should be
active at a time.

### Stage 0 --- Reconfirm the live baseline (first)

Implementation AI must: 1. Inspect local `git status`, branch, HEAD,
remote tracking and latest commits. 2. Preserve all tracked
modifications, untracked files, ignored user data and local artifacts.
3. Compare local HEAD with GitHub `main`; do not assume they match. 4.
Read `PROGRESS.md`, `PROJECT_AUDIT_STAGE0.md`, `DECISIONS.md`,
`Work_Log.md`, `docs/CHECKS.md`, phase plans and the latest commit. 5.
Report differences between the current local state and the repository
state reviewed in this document. 6. Run no destructive Git command. Do
not commit, push, reset, clean, stash or overwrite.

**Exit:** A verified current baseline report, with no files changed.

### Stage 1 --- Complete historical audit and owner intent

Follow the pending Stage 1 questions in `PROJECT_AUDIT_STAGE0.md`. Do
not ask the owner to repeat facts already established by repository
evidence. Ask only for intent, historical decisions, real-use experience
and unresolved approval.

Then reconstruct: - original product purpose and target users; -
approved local-first boundary; - the distinction between Zedu and
Zedeco; - authoritative decisions and superseded plans; - what is
implemented versus what the owner has personally used; - which
requirements remain mandatory for the first dependable release.

**Exit:** Owner intent and material historical conflicts are recorded.
No implementation is required for this stage.

### Stage 2 --- Produce a complete module maturity register

Create a read-only audit matrix covering every shipped user-facing
workflow and its supporting services. Group files by product capability,
not merely by folder.

For each module record: - user purpose and approved requirement; - UI
entry point and complete workflow; - primary services and data stores; -
upstream/downstream dependencies; - persisted data and migration
implications; - automated tests and what they actually cover; -
manual/browser/device/physical evidence; - known failure modes and
recovery; - privacy/security implications; - limitations and owner
decisions; - maturity classification and evidence links.

Use only these statuses: `VERIFIED`, `IMPLEMENTED — NOT FULLY VERIFIED`,
`LIMITED ACCEPTANCE`, `EVIDENCE-BLOCKED`, `DOCUMENT-CONFLICT`,
`DEFERRED`, `NOT IMPLEMENTED`, `UNKNOWN`.

**Exit:** Every existing module is accounted for. No broad refactor or
feature development during this audit.

### Stage 3 --- Close physical and device validation gates

Recommended order: 1. P0.8 real-device spike. 2. P2.10 physical-sheet
corpus. 3. P3.5 dependent robustness validation.

These are evidence-generation activities, not opportunities to quietly
lower thresholds. Any calibration change must be justified, tested, and
recorded in `DECISIONS.md`.

**Exit:** A go/no-go report with raw evidence, exact commands, actual
metrics, limitations and owner decision.

### Stage 4 --- Correct status and documentation integrity

Only after Stages 1--3 establish the facts: - reconcile P0.8, P2.10,
P3.5 and P4.3 status; - reconcile Phase 2/3 checklists with actual
acceptance evidence; - correct stale sprint and milestone records
without falsifying historical dates; - clarify P4.5's limited acceptance
boundary; - resolve public naming; - update README, checks, limitations
and progress records; - preserve append-only work-log history.

**Exit:** One coherent status source, with every unresolved item
explicitly identified.

### Stage 5 --- Risk-led module hardening

After the evidence gates, select one module at a time using this
priority order:

1.  Official score and answer-key correctness.
2.  Student/result data integrity, backup and restore.
3.  OMR recognition and review safety.
4.  Scan intake, batch recovery and identity matching.
5.  Exam and question lifecycle.
6.  Reporting/export correctness.
7.  Registration and institutional workflow completeness.
8.  Usability, accessibility, performance and maintainability.

Do not refactor a module merely because it looks old or could be
rewritten more elegantly. First identify a measurable defect, user
friction, risk or maintenance problem.

### Stage 6 --- Release-readiness decision

Do not equate a green build with a release. A release candidate
requires: - all release-blocking acceptance criteria met; - real-device
and physical-sheet gates passed; - independent QA review; - verified
backup/restore and migration recovery; - privacy/security and license
checks; - offline/installability validation; - user acceptance in a
realistic teacher workflow; - complete known-limitations and recovery
documentation; - owner approval.

Only the owner authorizes release, tagging, commits or pushes.

### Stage 7 --- Future Zedeco expansion

Only after the current Zedu foundation is dependable should we
consider: - curriculum/SLO/CLO mapping; - question-bank expansion and
paper-quality review; - student progress support; - teacher development
support; - institutional improvement workflows; - external exam
compatibility; - parent/family engagement and local-language support.

Each capability requires a separate concept brief, user need, data
model, privacy review, acceptance criteria and owner decision. Phase 5
features such as ML classification, ICR, barcode expansion and extended
multi-page sheets remain deferred until separately justified.

## 7. Required module audit checklist

The audit agent must answer these questions for every module:

1.  Does the module solve a defined user problem?
2.  Is the actual user-facing entry point present?
3.  Can the complete workflow be performed without developer tools?
4.  Are all required data writes persisted and recoverable?
5.  Are validation and error messages understandable?
6.  Are duplicate, missing, malformed and interrupted inputs handled?
7.  Are calculations deterministic and independently reproducible?
8.  Are uncertain OMR decisions routed to human review?
9.  Are official records protected from silent AI or automation edits?
10. Are unit tests, integration tests and UI tests appropriately
    separated?
11. Do tests assert meaningful outcomes rather than merely exercise
    code?
12. Are real-device or physical tests required, and have they actually
    run?
13. Does the module work offline where the product promises offline
    operation?
14. Are exports valid in the applications that users actually use?
15. Are privacy, security, licensing and accessibility risks controlled?
16. Are documentation, limitations and status records accurate?
17. Is the module ready for normal teacher use, or only for a controlled
    demonstration?

A module is not mature merely because it has a view, a service and a
test file.

## 8. Non-negotiable implementation-agent instructions

> You are the implementation agent, not the product owner. The Master
> Mind has supplied a maturity direction, not blanket permission to
> change the application.
>
> Start with a read-only baseline inspection. Preserve every existing
> local change and user data. Do not reset, clean, stash, overwrite,
> delete, commit, push, release, or change branches without explicit
> owner authorization.
>
> Do not start Phase 5. Do not reopen accepted P4.5 scope. Do not lower
> recognition thresholds or alter scoring rules without a recorded
> decision and owner approval.
>
> Do not add dependencies, cloud services, telemetry, accounts or paid
> APIs without approval.
>
> During the audit, inspect and report. Do not implement fixes
> opportunistically. Every finding must cite a file, code location,
> test, command output or reproducible workflow.
>
> Distinguish `VERIFIED`, `INFERENCE`, `UNKNOWN` and `CONFLICT`. A
> missing test is an evidence gap, not automatically proof of a code
> defect. A passing test is not proof of physical or production
> readiness.
>
> After the read-only baseline, produce the module maturity register and
> recommend exactly one next task. Stop for review before making
> changes.

## 9. QA agent instructions

> Independently challenge the module maturity register. Do not accept
> the implementation agent's claims without inspecting evidence.
>
> For every acceptance criterion, classify `PASS`, `FAIL`, `NOT RUN` or
> `BLOCKED`. Check negative paths, data integrity, retry/recovery,
> actual UI wiring and regression risk.
>
> Identify tests that are too shallow, duplicate, brittle or
> disconnected from the user workflow. Do not invent missing results.
>
> State explicitly which claims cannot be proven without a real device,
> printed sheet, physical capture or owner acceptance.
>
> Recommend the three highest-risk findings, then one next action.

## 10. Master Mind operating rule

I will act as the strategic reviewer and decision-maker for technical
direction: - maintain the whole-product view; - challenge premature
completion claims; - keep Zedu's current scope separate from Zedeco's
future ecosystem; - prioritize evidence, correctness and recoverability
over feature count; - require independent QA for high-consequence
changes; - give the owner one clear next action at a time.

I do not have continuous access to the local machine or background
visibility into OpenCode changes. The implementation agent must provide
current diffs, command output, test results and handover reports for
review.

## 11. Immediate next instruction

**The next task is a read-only current-state reconciliation and complete
module maturity audit --- not coding.**

The implementation agent should first confirm the local checkout against
the GitHub commit recorded above, then produce the maturity register. It
must not alter code or status documents during this first pass.

After that report, the Master Mind will select the first corrective task
based on evidence. The expected early priorities are P0.8, P2.10 and
P3.5, but their exact execution order and criteria must be confirmed
against the live local plans and owner availability.

------------------------------------------------------------------------

## 12. Repository evidence links

-   [Repository main
    branch](https://github.com/onlinezubair2/zedu/tree/main)
-   [Latest reviewed
    commit](https://github.com/onlinezubair2/zedu/commit/2f9fa2010f84fba179e16e1286ddcd05e22782c6)
-   [Stage 0 historical
    audit](https://github.com/onlinezubair2/zedu/blob/main/PROJECT_AUDIT_STAGE0.md)
-   [Progress and current
    status](https://github.com/onlinezubair2/zedu/blob/main/PROGRESS.md)
-   [Decision
    register](https://github.com/onlinezubair2/zedu/blob/main/DECISIONS.md)
-   [Work
    log](https://github.com/onlinezubair2/zedu/blob/main/Work_Log.md)
-   [Checks
    log](https://github.com/onlinezubair2/zedu/blob/main/docs/CHECKS.md)
-   [Limitations](https://github.com/onlinezubair2/zedu/blob/main/docs/limitations.md)
-   [Phase 2 recognition
    plan](https://github.com/onlinezubair2/zedu/blob/main/06-phase-2-sheet-recognition.md)
-   [Phase 3 robustness
    plan](https://github.com/onlinezubair2/zedu/blob/main/07-phase-3-robustness.md)
-   [Phase 4 institutional
    plan](https://github.com/onlinezubair2/zedu/blob/main/08-phase-4-institutional.md)
-   [Physical corpus
    procedure](https://github.com/onlinezubair2/zedu/blob/main/tests/corpus/P2.10_PROCEDURE.md)

**Final judgement:** Zedu has a strong foundation and a wide
implementation footprint. It is not yet release-mature across all
modules. The next stage is disciplined verification and risk-led
hardening---not expansion for its own sake.
