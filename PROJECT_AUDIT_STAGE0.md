# Project Zedeco - Historical Audit Stage 0 Baseline

**Status:** Stage 0 read-only baseline complete (11/12/26).
**Current step:** Stage 1 owner answers pending.
**Authority:** This file records audit evidence; it does not change project
status decisions. The owner separately authorized this context-update pass,
which changed documentation only. No implementation, work-item status change,
Git write, or phase advance is authorized until the owner completes the audit
and explicitly approves a next task.

## How to resume in a new chat

1. Read this file.
2. Read `PROGRESS.md` section 1 (Status Snapshot) and section 3 (Work Item Board).
3. Read `Work_Log.md` Session 74 and `docs/CHECKS.md`.
4. Ask for or collect the Stage 1 answers at the end of this file.
5. Do not reconcile conflicts by ticking boxes or changing statuses. Report them
   and wait for owner authorization.

## Repository baseline

| Item | Finding | Evidence | Status |
|---|---|---|---|
| Repository root | `D:\REA cloned apps\evalBee v2` | `git rev-parse --show-toplevel` | VERIFIED |
| Repository identity | `onlinezubair2/zedu`; 43 commits; no tags | `git remote -v`, `git rev-list --count HEAD`, `git tag --list` | VERIFIED |
| Branch / HEAD | `main` / `4aa2223bc0686ab830943ab3918826d5a67feb3c` | `git branch`, `git rev-parse HEAD` | VERIFIED |
| Latest commit | `docs: record P4.5 acceptance for connected-stage scope` | `git log -1` | VERIFIED |
| Remote sync | Live and local `origin/main` both `4aa2223` | `git ls-remote origin main`; no fetch | VERIFIED |
| Staged | None | `git diff --cached --name-status` | VERIFIED |
| Modified tracked | 13 files (after this context update) | `git status --porcelain` | VERIFIED |
| Untracked | 14 entries (after this context update) | `git status --porcelain` | VERIFIED |
| Local safety | Existing modifications and untracked files preserved | No destructive Git action performed | VERIFIED |

**Modified tracked:** `AUDIT_BRIEF.md`, `DECISIONS.md`, `PROGRESS.md`,
`README.md`, `Work_Log.md`, `docs/CHECKS.md`, `docs/limitations.md`,
`src/app.css`, `src/i18n/en.js`, `src/services/reports.js`,
`src/views/exams/exam-form-view.js`, `src/views/scan/scan-review-view.js`,
`tests/report-export-selftest.js`.

**Untracked:** `DOC-RECON-01_AUDIT.md`, `PROJECT_AUDIT_STAGE0.md`,
`REVIEW_QUEUE_EXPORT_INVESTIGATION.md`, `SESSION-2026-12-08.md`,
`TEST-P16-01_INVESTIGATION.md`, `Worked exam files/`,
`scripts/verify-report-charts.mjs`, `src/services/review-export.js`,
`tests/exam-form-class-picker-selftest.js`, `tests/review-export-selftest.js`,
and the four `zedeco-review-*` files.

Ignored local artifacts include `Tempgit-cred-store.txt`, `.audit-output/`,
`tmp-adm/`, and `tmp-adm-latest/`; they are not tracked. The credential file
contents were not inspected.

## Evidence map

| Area | Files |
|---|---|
| Programme / requirements | `01-programme-overview.md`, `02-product-definition.md`, `03-architecture-blueprint.md` |
| Phase plans | `04-phase-0-foundation.md` through `09-phase-5-reach-ml.md` |
| Roadmap / risks / metrics | `10-roadmap-milestones.md`, `11-risk-register.md`, `12-success-metrics.md` |
| Rev4 exam-production | `14-exam-platform-v3-integration-plan.md`, `EVALBEE_V2_TEACHER_ACADEMIC_INTEGRATION_PLAN.md` |
| Status / engineering logs | `PROGRESS.md`, `Work_Log.md` |
| Decisions | `DECISIONS.md` (85 numbered decisions D-001-D-085 plus template; latest D-085) |
| Review / risk registers | `13-review-remediation.md`, `11-risk-register.md`, `AUDIT_BRIEF.md`, `.audit-output/` |
| Limitations | `docs/limitations.md` |
| Gates / tests | `docs/CHECKS.md`, `package.json`, `tests/*-selftest.js`, `tests/run-tests.mjs` |
| Prior reconciliation | `DOC-RECON-01_AUDIT.md`, `REVIEW_QUEUE_EXPORT_INVESTIGATION.md`, `TEST-P16-01_INVESTIGATION.md` |

## Current documented state

| Area | Recorded state |
|---|---|
| Gate counts | 84 self-test suites / 4,233 assertions; lint 0; 131 modules; build green (64 SW files, ~3,045 KB); 7/7 report-chart pixel checks |
| Phase 0 | P0.1-P0.7 done; P0.8 not started |
| Phase 1 | P1.1-P1.6 done; Phase 1 checklist ticked; M1 milestone checkbox unchecked |
| Phase 2 | P2.1-P2.9 done; P2.10 not started |
| Phase 3 | P3.1-P3.4 done; P3.5 in progress and blocked by P2.10 |
| Phase 4 | P4.1, P4.2, P4.4 done; P4.3 board says done but checklist conflict; P4.5 accepted for connected-stage scope only |
| Phase 5 | Not started |
| Rev4 Phase E | Most items done; Q1.3 AI generation deferred |
| Milestones | M0-M5 all unchecked; no formal milestone acceptance recorded |
| Releases | None shipped; v1.0 expected at M3 |
| P4.5 | Accepted limited scope; full institutional workflow partially verified; do not reopen |

## Conflicts and stale records found (not fixed)

1. **P4.3 status conflict (OPEN).** `PROGRESS.md` board says P4.3 done
   (2026-12-07), but every P4.3 acceptance checkbox is unticked. The manifest and
   HTML-card service modules and tests exist, but no user-facing wiring for
   manifest download, Web Share, or the institutional relay was found outside
   the service modules/tests.
2. **Phase 2 and Phase 3 checklists (OPEN).** Many P2.2-P2.9 and P3.1-P3.5
   acceptance items remain unticked while the board marks the implementation
   items done. This may be stale documentation, but it is not formal acceptance
   evidence.
3. **README stale (CORRECTED IN CONTEXT UPDATE).** `README.md` previously said
   4,203 assertions and that `buildCSV`/`buildCombinedPDF` and the pixel test
   remained unverified. It now records 4,233 and the TEST-P16-01 completion.
4. **`docs/CHECKS.md` stale `test:unit` row (CORRECTED IN CONTEXT UPDATE).** It
   previously said no test files; it now records `tests/unit/core-smoke.test.js`
   with 3 passing tests.
5. **Sprint tracker stale (OPEN).** Some sprint rows say "not started" while the
   same work items are marked done on the board.
6. **P0.8 unresolved (OPEN).** Board says not started; an older validation note
   claimed done. No reproducible spike evidence was found.
7. **Naming unresolved (OPEN).** Programme says EvalBee Clone; display brand is
   Zedu (D-048); repository is `zedu`; "Zedeco" is not found in project records.
8. **Physical evidence missing (OPEN).** P2.10 real-sheet corpus is not collected;
   the supplied worked-exam pack is digital renders. No print-to-photo validation.
9. **AUDIT_BRIEF stale (MARKED HISTORICAL).** It records an older state (35
   suites / 1,597 assertions; test:unit matching no files). A dated stale-status
   note now points readers to current evidence.

## Stage 1 - Origin and intended outcome (answers pending)

Please answer only these questions. Short answers are fine; "Not sure - please
verify from the repository" is acceptable.

**Naming check:** is "Zedeco" the official current name, a rename, or just a
label for this audit? Repository evidence uses EvalBee Clone and Zedu.

### A. Original purpose

1. How did Zedeco begin?
   - Completely new project
   - Rebuild/replacement of an existing exam/OMR application
   - Mixture of existing system and new development
   - Not sure - investigate the repository
2. What was the main intended purpose?
   - Exam processing and optical mark recognition
   - A broader educational platform
   - Both
   - Something else - I will explain
3. Who was the original intended user group?
   - One teacher
   - One college or institution
   - Multiple institutions or users across devices
   - Not decided at the beginning
   - Not sure - investigate the repository
4. In your own words, what problem did you originally want Zedeco to solve, and
   what should a successful finished product do?
5. Which original requirements mattered most to you - accuracy, offline
   operation, cost, ease of use, printing, scanning, student privacy,
   institutional workflows, or something else?

### B. Milestones and project history

6. What major milestones do you remember, in approximate chronological order?
7. Which important features, decisions, or experiments were added, removed,
   postponed, or redesigned?
8. Did you or another AI ever change the project direction? If so, what changed,
   why, and who approved it?
9. What do you personally know works today from actual use, not from a plan or a
   report?
10. What remains unfinished, unreliable, or uncertain from your perspective?
11. What may previous AI assistants or contributors have misunderstood,
    forgotten, assumed without evidence, or left incomplete?

## Answers

_Pending owner response._

## Next step

After the Stage 1 answers are recorded, proceed to Stage 2: reconstruct
decisions, requirements, and scope against repository evidence. Do not start
Stage 3, implementation, or any status correction before that.
