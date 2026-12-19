# STAGE A - Requirements and Evidence Reconciliation

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Baseline:** `main` at `2f9fa2010f84fba179e16e1286ddcd05e22782c6`
**Task type:** Repository-only audit and reconciliation
**Implementation:** None. No code, tests, statuses, decisions, existing documents, or Git history changed.
**Exit gate:** Owner review and explicit authorization before Stage B.

---

## 1. Baseline and integrity

| Item | Finding |
|---|---|
| Branch | `main` |
| HEAD | `2f9fa2010f84fba179e16e1286ddcd05e22782c6` |
| Tracking | `origin/main` at the same SHA |
| Staged files | None |
| Modified tracked files | None |
| Untracked material | `SESSION-2026-12-08.md`, `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`, `Worked exam files/`, `zedeco-review-*` |
| Ignored material | Existing `.audit-output/`, `node_modules/`, `dist/`, `tmp-adm*`, credential/temp files, and other local artifacts |
| Stage 1.2 report | Present and untracked |
| Changes made by this stage | Only this report file was created; no source, test, status, decision, or existing documentation change |

No commit, push, pull, fetch, reset, clean, stash, checkout, or rebase was performed.

---

## 2. Sources inspected

- `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`
- `PROJECT_AUDIT_STAGE0.md`
- `DOC-RECON-01_AUDIT.md`
- `PROGRESS.md`
- `DECISIONS.md`
- `README.md`
- `docs/CHECKS.md`
- `docs/limitations.md`
- `04-phase-0-foundation.md` §4.8
- `05-phase-1-core-grading.md` §5.1-§5.6
- `06-phase-2-sheet-recognition.md` §6.1-§6.10
- `07-phase-3-robustness.md` §7.1-§7.6
- `08-phase-4-institutional.md` §8.3-§8.5
- `09-phase-5-reach-ml.md`
- `10-roadmap-milestones.md`
- `13-review-remediation.md` §13.4
- `14-exam-platform-v3-integration-plan.md`
- `tests/corpus/P2.10_PROCEDURE.md`
- `tests/corpus/corpus-gate.mjs`
- `.gitignore`
- Relevant source and tests: `src/services/authorization.js`, `src/services/delivery.js`, `src/services/delivery-html.js`, `src/views/results/results-list-view.js`, delivery tests, `src/views/scan/scan-review-view.js`, `src/services/review-export.js`, `src/services/reports.js`, `tests/report-export-selftest.js`, `scripts/verify-report-charts.mjs`.

---

## 3. Requirements and evidence register

Status reflects repository evidence, not a new acceptance decision.

| Ref | Controlling source | Current evidence | Current recorded status | What remains unverified | Owner/Master Mind input needed | Readiness |
|---|---|---|---|---|---|---|
| P4.3 delivery | `08` §8.3; D-033; `PROGRESS.md` board/checklist | `delivery.js` and `delivery-html.js` exist; `delivery-selftest.js`, `delivery-html-selftest.js`, `delivery-html-wire-selftest.js` exist; no `delivery`/manifest/Web Share/relay references found in `src/views/results/results-list-view.js` | Board `done`; checklist fully unticked | User-facing manifest download, Web Share, HTML card exposure, relay settings/confirmation/HTTPS path | Choose: implement remaining UI/relay, defer, or remove; institution relay endpoint needed for full relay proof | Implementation-ready for manifest/HTML/share after authorization; relay blocked on institutional input |
| Phase 2 acceptance | `06` §6.1-§6.10; `PROGRESS.md` checklists | Many P2.2-P2.9 checklist items unticked; implementation/test evidence exists in Work_Log and suites | Board rows mostly `done`; checklists inconsistent | Objective mapping of each checkbox to test/measurement; P2.10 physical evidence | Owner acceptance of evidence mapping; status changes not yet authorized | Reconciliation-ready; status updates need owner |
| Phase 3 acceptance | `07` §7.1-§7.6; `PROGRESS.md` checklists | P3.1-P3.4 checklists largely unticked; P3.5 open | Board P3.1-P3.4 `done`; P3.5 `in progress` | Evidence mapping; corpus calibration; real-sheet gate | Owner acceptance; physical corpus | Partially blocked by P2.10 |
| P0.8 real-device spike | `04` §4.8; D-019/D-020; `PROGRESS.md` | Board `not started`; older validation note claimed done; no reproducible spike evidence found | Conflict | iOS/Android captures, marker detection, residuals, bubble accuracy, licence scan | Perform spike or explicitly waive | Blocked on owner action/waiver |
| P2.10 physical corpus | `06` §6.10; D-028; `13` §13.4 | No formal corpus; owner reports limited personal checking of some student-filled physical sheets | `not started` | 40 core + 20 degradation photos, two phones/two lighting/two instruments, two printers/two paper stocks, double labelling, third-person adjudication, SHA-256 manifest | Approve revised procedure/storage; collect corpus | Blocked on owner |
| P2.10 procedure/gate mismatch | `06` §6.10; D-028; `tests/corpus/P2.10_PROCEDURE.md`; `tests/corpus/corpus-gate.mjs` | Procedure says minimum 10 clean + 5 degraded and “as many as you can reasonably do”; gate uses `MIN_IMAGES = 1`; pass requires only accuracy/silent rate; no category/metadata/adjudication enforcement | Not reconciled | Procedure, storage, privacy, and gate enforcement | Authorize Stage B2 correction | Implementation-ready after authorization; must precede corpus collection |
| P2.10 storage/privacy | D-028; `06` §6.10; `.gitignore`; procedure | Procedure directs images into `tests/corpus/images/`; D-028 says corpus stays outside public repository; `.gitignore` has no corpus entry | Conflict | Safe owner-controlled storage outside checkout; no names/rolls/faces/metadata in committed artifacts | Approve storage design | Blocked on owner decision |
| P3.5 / M3 release gate | `07` §7.5; `10` §10.2; D-028 | P3.5 in progress; synthetic harness green; real-sheet gate open | `in progress` | Real-sheet thresholds, calibration, release checklist | Owner physical corpus and acceptance | Blocked on P2.10/P0.8 |
| M0-M5 milestones | `10` §10.2; `PROGRESS.md` | All milestone checkboxes unchecked | No formal milestone passed | Formal evidence/acceptance for each milestone | Owner/Master Mind acceptance decisions | Not ready |
| Sprint tracker | `PROGRESS.md` sprint table | Some rows say `not started` while board rows say `done` | Stale | Reconciliation only; do not rewrite history | Owner authorization for any status record change | Report-only |
| P4.5 scope | `08` §8.5; `PROGRESS.md` Sessions 67-68 | Connected-stage flow accepted; full institutional pack/batch-PDF/delivery outside scope | `done (accepted scope)` | Full institutional workflow; exam-bound packs; distinct delivery/processing | Do not reopen without new approval | Closed within accepted scope |
| Multiple institutions | Stage 1.2 owner answer; D-070; `src/services/authorization.js` | Local roles/institution records exist; no secure cross-institution isolation | Not implemented as secure tenancy | Meaning of “multiple institutions”; secure isolation; server/backend if required | Owner/Master Mind decision required | Blocked |
| Zedeco integration boundary | Stage 1.2 owner answer; `PROJECT_AUDIT_STAGE0.md` | Zedeco is broader project; Zedu is a component; no broader Master Plan found | Pending | Integration contract, data boundaries, release implications | Master Plan required | Blocked |
| B5/B6 | Stage 1.2 owner answers | Owner cannot determine independently | Pending | Unfinished/unreliable items; contributor misunderstandings | Master Mind/owner input required | Blocked |
| Release scope/gate | `07` §7.5; `10` §10.2; `README.md`; `docs/limitations.md` | Documented v1.0/M3 gate exists; no approved narrower release definition | Proposed only | Which capabilities are mandatory for first dependable release | Owner/Master Mind decision required | Blocked |
| Stage 1.2 relationship recording | Stage 1.2 report; `PROGRESS.md` audit row | Owner confirmed Zedeco/Zedu relationship; `PROGRESS.md` still says naming unresolved | Documentation conflict | Authorized dated clarification/status update | Owner authorization for documentation change | Report-only now |

---

## 4. Ranked implementation queue

| Rank | Task | Why this rank | Can proceed under existing specs? | Blocker |
|---|---|---|---|---|
| 1 | Stage B2 - correct P2.10 procedure, storage/privacy, and gate enforcement | Highest release risk; current gate can pass from one image; procedure conflicts with controlling spec; must be fixed before any real data collection | Yes, after owner authorization; do not weaken `06` §6.10/D-028 | Owner authorization only |
| 2 | Stage B1 - P0.8 evidence or waiver | Release gate depends on it; no reproducible evidence | No | Owner physical action or explicit waiver |
| 3 | Stage B3/B4 - P2.10 corpus and P3.5/M3 gate | Required for dependable physical OMR claim | No | Owner physical corpus and acceptance |
| 4 | Stage C1 - P4.3 delivery scope | User journey incomplete; manifest/share/html implementable; relay needs institution endpoint | Partially; manifest/HTML/share yes; relay needs input | Owner scope decision and institutional endpoint |
| 5 | Stage C2 - Phase 2/3 acceptance evidence mapping | Needed to make board/checklist honest; mostly repository evidence | Yes, but status changes need owner | Owner acceptance/status authorization |
| 6 | Stage D - Teacher/institution journey and UX audit | Improves maturity after release-critical recognition risks are addressed | Yes, but should follow B/C | Owner prioritization |
| 7 | Stage E - Formal release gate | Must come last; currently blocked | No | B/C/D completion and owner approval |

**Recommended first bounded implementation task after Stage A approval:** Stage B2. It can be completed without real student data and prevents an unsafe corpus collection under a weaker procedure.

---

## 5. Exact conflicts requiring approval

1. **P2.10 procedure vs controlling spec.** `tests/corpus/P2.10_PROCEDURE.md` permits “as many as you can reasonably do” and a minimum of 10 clean + 5 degraded; `06` §6.10 and D-028 require 40 core + 20 degraded with specified coverage, double labelling, and adjudication.
2. **P2.10 gate enforcement.** `tests/corpus/corpus-gate.mjs` uses `MIN_IMAGES = 1` and can report PASS without corpus dimensions, category coverage, manifest metadata, or adjudication.
3. **P2.10 privacy/storage.** The procedure directs captures into `tests/corpus/images/`; D-028/`06` §6.10 require the corpus outside the public repository. `.gitignore` does not ignore that folder.
4. **P4.3.** Board `done` vs fully unticked checklist and no verified user-facing delivery/relay.
5. **Phase 2/3.** Board `done` vs largely unticked acceptance checklists.
6. **P0.8.** Board `not started` vs older note claiming completion; no reproducible evidence.
7. **M0-M5.** No formal milestone checkbox is signed.
8. **Sprint tracker.** Stale `not started` rows conflict with board `done` rows.
9. **P4.5.** Accepted connected-stage scope vs historical full institutional aspiration; do not reopen.
10. **Zedeco/Zedu relationship.** Owner confirmed the relationship, but `PROGRESS.md` still records the naming as unresolved. A dated documentation clarification would be needed; not authorized in Stage A.
11. **Multiple institutions.** Target level confirmed, but secure cross-institution implementation is not defined or implemented.
12. **Master Plan absent.** No broader Zedeco Master Plan is available; integration and release scope cannot be finalized.

---

## 6. Stage A exit gate

Stage A is complete as a repository-only reconciliation report.

- No source code, tests, existing documentation, decisions, or status records were changed.
- No commit, push, or Git write occurred.
- The Stage 1.2 report and all untracked/ignored files are preserved.
- The owner must review this report and explicitly authorize Stage B before any implementation.
- Recommended first authorized task: **Stage B2 — P2.10 procedure, storage/privacy, and gate-enforcement correction.**

No Stage B work has started.
