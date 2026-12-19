# STAGE 1 — HISTORICAL AUDIT AND OWNER INTENT REPORT

- **Programme:** Zedu Maturity Closure
- **Governing document:** `ZEDU_MATURITY_DIRECTIVES_v1.md` — **MISSING from the repository and working directory**
- **Repository:** `onlinezubair2/zedu`
- **Local root:** `D:\REA cloned apps\evalBee v2`
- **Branch:** `main`
- **Baseline:** `d7a5ebff1bd004b2481164375dcff4b3953c75d9` (equal to `origin/main`; 0/0)
- **Inspection mode:** read-only; only this report was created
- **Stage 1 status:** **CONDITIONAL — historical reconstruction and owner-intent consolidation complete; owner decisions and the governing document remain outstanding**
- **Evidence labels:** VERIFIED, INFERENCE, UNKNOWN, CONFLICT

> **Governing-document discrepancy:** Stage 0 recorded that
> `ZEDU_MATURITY_DIRECTIVES_v1.md` was absent. It is still absent at this Stage 1
> inspection. The Stage 1 reconstruction therefore uses the repository programme
> (`01`–`13`), the decision log, the later stage reports, and the already-recorded
> owner answers in `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`.
> Where this report says “the governing baseline,” and the document is unavailable,
> the finding is **UNKNOWN**, not a substitute specification.

---

## 1. Baseline and sources

| Item | Finding | Class |
|---|---|---|
| HEAD / remote | `d7a5ebf` / `d7a5ebf`; ahead-behind 0/0 | VERIFIED |
| Tracked tree | clean; no staged/tracked modifications | VERIFIED |
| Local-only material | `Worked exam files/`, `SESSION-2026-12-08.md`, four `zedeco-review-*` files preserved | VERIFIED |
| Stage 0 report | `STAGE_0_LIVE_BASELINE_RECONCILIATION_REPORT.md` | VERIFIED |
| Existing Stage 1.2 owner answers | `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md` | VERIFIED |
| Stage A requirements reconciliation | `STAGE_A_REQUIREMENTS_EVIDENCE_RECONCILIATION.md` (historical; predates P4.3-C and the P2.10 controls corrections) | VERIFIED |
| Older audit baseline | `PROJECT_AUDIT_STAGE0.md` (historical 11/12/26) | VERIFIED |
| Governing directives | `ZEDU_MATURITY_DIRECTIVES_v1.md` | **UNKNOWN / CONFLICT — missing** |

Primary sources used: `01-programme-overview.md`, `02-product-definition.md`,
`03-architecture-blueprint.md`, `04`–`09`, `10-roadmap-milestones.md`,
`DECISIONS.md`, `PROGRESS.md`, `Work_Log.md`, `docs/CHECKS.md`,
`docs/limitations.md`, `README.md`, `STAGE_1_2_*`, `STAGE_A_*`,
`PROJECT_AUDIT_STAGE0.md`, B3.14, P4.3-C, D1 and bridge reports.

---

## 2. Original product purpose and target users

### 2.1 Repository-established purpose (VERIFIED)

`01-programme-overview.md` §1.1 and `02-product-definition.md` §2.1 define the
product as a **browser-based, local-first OMR exam-evaluation system** for
paper-based multiple-choice exams. The canonical workflow is:

**Register students -> create exams -> print OMR sheets -> scan (camera or PDF) ->
auto-grade -> reports/ranking.**

The product requirement is explicitly local-first: no server, no account, no
cloud; data stays in the browser; the only permitted off-device feature is an
explicitly opt-in, disabled-by-default institutional delivery hook (`02` §2.1;
D-003; D-033).

### 2.2 Owner-confirmed purpose and target levels (VERIFIED, owner input)

The recorded owner answers in `STAGE_1_2_*` §2 establish:

- **A0:** Zedeco is the broader project; Zedu is one basic functional component;
  Zedu is being matured first and is intended to integrate into Zedeco later.
- **A2:** Purpose is both examination processing/OMR and a broader educational
  role within Zedeco.
- **A3:** Target levels are the individual teacher, HOD/principal/institution, and
  multiple institutions. The *actual repository support* is assessed separately
  (see §4–§5); the target level is not evidence that secure multi-institution
  support exists.
- **A5:** Accuracy, offline operation, cost, ease of use, printing, scanning,
  privacy and institutional workflows are all important; the owner did not rank
  them.

### 2.3 Zedu versus future Zedeco (VERIFIED relationship; UNKNOWN contract)

- Repository/display identity is **Zedu** (D-048); internal identifiers and data
  contracts remain EvalBee Clone identifiers by design.
- D-087 records that Zedu maturity precedes Zedeco escalation and that the
  repository, history and identity must not be renamed or merged without a new
  decision.
- The Firebase project ID `zedeco` is the hosting project name; it is **not** a
  product rename of Zedu.
- The exact future Zedeco product scope, integration contract and data boundary
  are **not defined** in the repository. The broader Zedeco Master Plan is absent
  (`STAGE_1_2_*` §9). This is an **UNKNOWN** integration boundary, not permission
  to invent one.

---

## 3. Approved local-first architecture and boundaries

| Decision | Effect | Source |
|---|---|---|
| D-001 | Greenfield build; reproduce predecessor feature inventory with improved architecture designed in | `DECISIONS.md:9` |
| D-002 | Vite + vanilla ES modules; two IndexedDB databases; Canvas2D recognition; no framework | `DECISIONS.md:16` |
| D-003 | **Local-first is inviolable:** no account, no cloud, no telemetry; data never leaves the browser; only the opt-in institutional hook may send data off-device | `DECISIONS.md:23` |
| D-004 | Classical pipeline first; ML only on already-routed review crops; no silent ML decision | `DECISIONS.md:29` |
| D-009 | ArUco-first registration; legacy fallback; frozen sheet geometry/template contract | `DECISIONS.md:60` |
| D-012 | Never silently resolve an ambiguous mark; human review and export gating | `DECISIONS.md:78` |
| D-033 | Institutional relay: HTTPS only, opt-in, disabled by default, confirmation, stated token risk | `DECISIONS.md:244` |
| D-070 | Rev4 local-only restricted release: local teacher workspace; no secure multi-user/tenant isolation; no backend authorization claim; billing/AI out of scope | `DECISIONS.md:544` |
| D-087 | Zedu maturity precedes Zedeco; retain Zedu identity | `DECISIONS.md:734` |

**Deployment boundary (VERIFIED):** Firebase Hosting serves only the static Vite
build at `https://zedeco.web.app`; no Firestore, Realtime Database, Storage,
Functions, Firebase Authentication, analytics or telemetry was introduced
(`TEMPORARY_BRIDGE_HANDOVER_REPORT.md`). The app continues to store data in local
IndexedDB. Desktop and mobile IndexedDB stores are independent; no synchronization
was added.

**Boundary conclusion:** the Firebase deployment is consistent with D-003 because
it is static hosting, not a data service. The only off-device application path
remains the opt-in institutional relay, which is disabled by default and still
requires an institution endpoint.

---

## 4. Authoritative historical decisions and superseded plans

### 4.1 Decisions that still govern (VERIFIED)

- D-001/D-002/D-003/D-004: greenfield, vanilla/local-first, classical-first.
- D-009/D-011/D-012/D-013/D-014: ArUco registration, confidence bands/routing,
  no silent ambiguity, CCIMBGI/hybrid metric, capture gates.
- D-021/D-022/D-028: marker-spacing dpi/still capture, confidence refinements,
  real-sheet corpus as a release gate.
- D-031/D-033: installability checks and the opt-in institutional relay.
- D-048: Zedu display brand; internal identifiers retained.
- D-070: Rev4 local-only restricted architecture; no secure multi-tenancy claim.
- D-083: P4.2 reusable annual OMR stock supersedes pre-filled packs.
- D-086: effective M4 scope = P4.1, D-083 annual stock, P4.3, P4.4, and the
  owner-accepted connected-stage P4.5; exam-bound pack/batch-PDF/distinct
  delivery stay outside approved scope.
- D-087: Zedu precedes Zedeco; retain identity.
- D-088/D-089: P0.8 preparation; D-020 RETAIN_CONDITIONAL; owner workflow.

### 4.2 Superseded or refined directions (VERIFIED)

| Old direction | Current direction | Source |
|---|---|---|
| EVB sheet family with Set number A-D | EVB retired; ADM only in the UI/catalogue | D-074 |
| Rich answer-key CSV schema | Minimal `set,QNo,answer,testId`; negative marking at exam level; paper generation deferred | D-075 |
| Class-specific pre-filled packs | Reusable annual OMR stock | D-083 |
| Full institutional exam-bound pack/batch-PDF/delivery as M4 | Restricted connected-stage P4.5 scope; delivery is P4.3-C | D-086, owner acceptance 11/12/26 |
| Earlier P4.3 “done” board status | P4.3-C completed with UI wiring/tests on 14/12/26 | `STAGE_P4_3_C_*`; `PROGRESS.md:214` |
| P0.8 “not started” | Prepared/CONDITIONAL with owner workflow; real captures still absent | D-088/D-089; `PROGRESS.md:189` |

### 4.3 Historical records that are stale (CONFLICT, historical)

- `PROJECT_AUDIT_STAGE0.md` still records P4.3 as an open conflict, P0.8 as
  not started, 84 suites/4,233 assertions, and 64 SW files. It is a historical
  baseline; current `PROGRESS.md` and later reports supersede those statuses.
- `STAGE_1_2_*` and `STAGE_A_*` predate P4.3-C, the P2.10 control corrections,
  D-1 and the deployment. Their owner answers remain valuable, but their open
  P4.3/P2.10-harness conflicts are historical.
- These files were not modified.

---

## 5. Implemented functionality versus owner use/acceptance

### 5.1 Implemented and verified by repository evidence (VERIFIED / record-based)

- Phase 0 foundation: scaffold, storage/migrations, i18n, shell, register, PWA,
  test infrastructure (P0.1–P0.7).
- Phase 1 grading core: question types, keys, results/backup, scoring, ranking,
  analytics, reports/exports (P1.1–P1.6).
- Phase 2 recognition: geometry/renderer, ArUco registration, thresholding, mark
  confidence, review queue, camera/batch, Quick Scan (P2.1–P2.9).
- Phase 3 robustness: adaptive/Sauvola, CCIMBGI, hybrid fill, capture gates
  (P3.1–P3.4); P3.5 harness exists but is not release-complete.
- Phase 4: P4.1 bulk intake, P4.2 annual stock, P4.3-C delivery, P4.4 SIS CSV,
  P4.5 connected-stage promotion.
- Rev4 exam production: users/institutions/roles, syllabus versioning, question
  bank/import/review, deterministic sets, DOCX, bubble sheets, atomic save,
  billing-disabled; Q1.3 AI deferred (D-070/D-072).

### 5.2 Owner-accepted or personally used (VERIFIED owner input)

- **P4.5:** accepted for the connected-stage scope only, 11/12/26: key save ->
  Quick Scan/review -> promote -> native results -> SIS CSV (`PROGRESS.md:216`;
  D-086). Full institutional pack/batch-PDF/delivery is not accepted.
- **P4.2:** annual-stock direction is owner-approved (D-083).
- **Rev4 local-only architecture:** owner-approved (D-070).
- **B4:** owner personally checked some physical PDF bubble sheets filled by
  students and examined the resulting OMR processing/results. This is limited
  owner use, **not** a corpus, not P2.10, and not comprehensive physical validation
  (`STAGE_1_2_*` §6).

### 5.3 Implemented but not owner-accepted / not end-to-end proven

- **P4.3-C:** board done, checklist ticked, and the completion report is PASS;
  source/tests are committed. There is no separate owner acceptance record, and
  real mobile share-sheet behaviour plus a real institution endpoint remain
  untested. The classification is implementation/verification evidence, not
  personal owner acceptance.
- **Phase 2/3 checklists:** implementation evidence exists, but many historical
  checkboxes are unticked; formal acceptance is not signed.
- **P4.1/P4.4, demo, UI, reports:** implemented and tested; not all have a
  separate owner acceptance statement.

### 5.4 Not implemented / deferred

- Phase 5 (P5.1–P5.6, S17) — not started.
- Q1.3 AI generation/tagging — deferred behind an approved backend.
- Secure multi-institution tenancy — not implemented (D-070).
- Full exam-bound institutional pack/batch-PDF/distinct delivery — outside
  accepted P4.5 scope.

**Evidence rule applied:** implementation, automated tests and board status are
not converted into owner personal acceptance.

---

## 6. Mandatory requirements for the first dependable release

### 6.1 Documented programme definition (VERIFIED)

`01-programme-overview.md` §1.4 and `10-roadmap-milestones.md` §10.2 define the
release sequence:

| Release | Milestone | Documented gate |
|---|---|---|
| **v1.0** | **M3** | Phase 0–3 complete; P0.8/P2.10 real-sheet corpus; P3.5 synthetic targets and real-sheet gate (silent error ≤0.5% of auto-accepted, per-mark ≥98%); installability/offline/licence/release checklist; v1.0.0 tag |
| **v1.1** | M4 | P4.1, P4.2 annual stock, P4.3 delivery, P4.4 SIS, accepted P4.5 scope |
| **v1.2** | M5 | P5.1–P5.6 plus S17 |

`07` §7.5 and `10` §10.2 make P2.10 and P3.5 mandatory for M3. `04` §4.8 makes
P0.8 a foundational gate; D-019 makes the dictionary freeze depend on it.

### 6.2 Owner-approved / unapproved scope (VERIFIED vs UNKNOWN)

- The programme's v1.0/M3 gate is documented, but **no formal owner acceptance of
  a first-release definition is recorded** (`STAGE_1_2_*` §7/§11: proposed
  success definition is NOT APPROVED).
- The hosted Firebase deployment is a **preview/operational bridge**, not a
  release: no tag, no milestone passed, no v1.0/v1.1/v1.2 claim
  (`PROGRESS.md:73-74`, `git tag --list` empty).
- The owner has not decided whether the first dependable release is the strict
  local v1.0/M3 or a broader institutional scope. This is a Stage 1 owner
  decision (see §10).

---

## 7. Outstanding historical conflicts, ambiguities and approvals

| # | Conflict / ambiguity | Evidence | Status | Class |
|---|---|---|---|---|
| 1 | Governing directives missing | `ZEDU_MATURITY_DIRECTIVES_v1.md` absent | Cannot compare to governing baseline; Stage 2 blocked | UNKNOWN / CONFLICT |
| 2 | P0.8 no real-device evidence | `PROGRESS.md:189`; external `results.md`; `originals/` 0 | CONDITIONAL; C1–C3 NOT RUN, C4 CONDITIONAL, C5 recorded | VERIFIED |
| 3 | D-020 source/legal notice | external `licence-audit.json`; D-089 | RETAIN_CONDITIONAL; legal/source review pending | VERIFIED |
| 4 | P2.10 no physical corpus | 13 ODs `OPEN`; release checklist `BLOCKED`; `ZEDU_CORPUS_DIR` unset; `manifest.csv` absent; `images/` empty | BLOCKED / NOT STARTED | VERIFIED |
| 5 | P3.5 calibration/release | P3.5 in progress; no corpus calibration/release run | BLOCKED by P2.10 | VERIFIED |
| 6 | P4.3 done by record vs no owner acceptance / no real endpoint | board + checklist + P4.3-C report; no owner acceptance record; real mobile/endpoint untested | Implementation evidence only | VERIFIED / INFERENCE |
| 7 | Phase 2/3 checklists largely unticked | `PROGRESS.md` checklists; board `done` | Formal acceptance inconsistent | CONFLICT |
| 8 | M0–M5 no formal sign-off | `PROGRESS.md:745-750` | None passed; M2/M3 blocked, M4 partial, M5 not started | VERIFIED |
| 9 | `docs/CHECKS.md` build count | line 17: 64 SW/~3,045 KB; line 27/PROGRESS: 66 SW/3,066 KB | Current documentary conflict | CONFLICT |
| 10 | Historical audit stale | `PROJECT_AUDIT_STAGE0.md`; `STAGE_1_2_*`; `STAGE_A_*` | Read as history; current PROGRESS/reports win | CONFLICT (historical) |
| 11 | Multiple institutions | A3 target; D-070 local-only; no secure tenancy | Target only; not implemented/verified | VERIFIED |
| 12 | Zedeco integration contract | A0/D-087; no Master Plan | Relationship known; contract UNKNOWN | UNKNOWN |
| 13 | B5/B6 | `STAGE_1_2_*` §2 | Owner cannot determine; Master Mind input pending | UNKNOWN |
| 14 | Release scope | `STAGE_1_2_*` §7, §10; `01` §1.4; `10` §10.2 | Documented gate exists; owner-approved first-release definition absent | UNKNOWN |
| 15 | P4.5 scope | D-086; `PROGRESS.md:216` | Accepted connected-stage; do not reopen | VERIFIED |

No conflict above changes the Stage 0 deployment evidence: the Firebase bridge is
live, but real iOS/Android testing remains NOT RUN and no release is claimed.

---

## 8. Differences from the governing baseline

### 8.1 Against `ZEDU_MATURITY_DIRECTIVES_v1.md`

**UNKNOWN / CONFLICT:** the file is absent. The Stage 1 report cannot state
differences from a document it cannot read. This is the primary Stage 2 blocker.

### 8.2 Against the historical `PROJECT_AUDIT_STAGE0.md` (11/12/26)

| Historical | Current | Difference |
|---|---|---|
| HEAD `4aa2223` | `d7a5ebf` | History advanced through B3.14/P4.3-C/D1/bridge |
| 84 suites / 4,233 assertions | 95 suites / 5,058 assertions (recorded) | +11 suites / +825 assertions |
| 64 SW / ~3,045 KB | 66 SW / 3,066 KB (P4.3-C/deployment record) | +2 files; `docs/CHECKS` build row stale |
| P0.8 not started | Prepared / CONDITIONAL | Advanced, not complete |
| P4.3 conflict open | P4.3-C complete (no owner acceptance record) | Implementation resolved; acceptance not recorded |
| D-020 unresolved | RETAIN_CONDITIONAL | Refined; source/legal pending |
| No Firebase deployment | Live at `https://zedeco.web.app` | Temporary bridge deployed |
| Stage 1 answers pending | A0–A5/B1–B4 incorporated; B5/B6 pending | Partial closure |

---

## 9. Stage 1 exit assessment

| Area | Assessment |
|---|---|
| Original purpose/users | Reconstructed from `01`/`02` plus owner A0–A3/A5 | Complete |
| Local-first architecture | D-003/D-002/D-070 plus static hosting boundary | Complete |
| Zedu/Zedeco distinction | A0/D-048/D-087; future contract absent | Partial — contract UNKNOWN |
| Historical decisions/supersessions | D-001–D-089 reviewed; key supersessions recorded | Complete |
| Implemented vs owner-used/accepted | Separated; P4.3 implementation ≠ owner acceptance; P4.5 owner scope preserved | Complete |
| First-release requirements | Documented v1.0/M3 gate found; owner-approved first-release definition absent | Partial |
| Outstanding conflicts | P0.8, D-020, P2.10, P3.5, P4.3 acceptance, Phase 2/3, M0–M5, docs conflict, missing governing doc | Recorded |
| Owner questions | Consolidated to four decision areas | Complete |

**STAGE 1 EXIT: CONDITIONAL / NOT FULLY CLOSED.**

- The historical audit and owner-intent consolidation are complete from the
  available repository evidence.
- The governing document is missing, so Stage 2 cannot be reconciled to it.
- Four owner decision areas remain (below). Stage 2 must not start until the
  governing document is supplied and the owner decisions are recorded.

---

## 10. Owner questions (only genuinely unresolved)

### Q1 — Governing directives and the Zedu/Zedeco boundary

**What decision is needed:** Please provide or confirm the authoritative
`ZEDU_MATURITY_DIRECTIVES_v1.md` (and, if it exists, the broader Zedeco Master
Plan). Also confirm whether Zedeco is a **future separate product that will reuse
Zedu**, rather than a rename of Zedu now.

**Why records cannot answer:** the directives file is absent; the recorded owner
answer A0 and D-087 establish only that Zedeco is broader and Zedu is a component
to be integrated later. They do not define the integration contract, data
boundaries or Master Plan.

**Alternatives/consequences:** if Zedeco is a future separate product, current
Zedu identity and D-048/D-087 remain; if it is a rename, that conflicts with
D-048/D-087 and needs a new architecture decision. Without the directives, Stage 2
cannot compare the programme baseline.

**Does it block the first release?** It blocks Stage 2 and release-governance
reconciliation; it does not block the already-hosted static preview.

---

### Q2 — What is the “first dependable release”?

**What decision is needed:** Choose one:

1. **Strict v1.0/M3 local release** — local OMR core with P0.8/P2.10/P3.5 physical
   validation; no institutional Phase 4 claim.
2. **Institutional v1.1/M4 release** — include P4.1, P4.2 annual stock, P4.3
   delivery, P4.4 SIS, and the accepted P4.5 connected-stage scope.
3. **A limited hosted preview now** — use `https://zedeco.web.app` for owner
   testing only, while explicitly not calling it a release.

**Why records cannot answer:** the programme documents v1.0/M3, but the owner has
not formally approved a first-release definition. The Stage 1.2 proposed success
definition is marked **NOT APPROVED**. P4.3 is implemented by record but has no
owner acceptance; P4.5 is accepted only for its connected-stage scope.

**Alternatives/consequences:** option 1 keeps the documented M3 gate and requires
P0.8/P2.10/P3.5; option 2 expands the gate to institutional evidence and a real
institution endpoint; option 3 must not be reported as a release. The choice
determines whether P4.3/P4.5 are mandatory for the first release.

**Does it block the first release?** **Yes** — it defines the release gate.

---

### Q3 — Physical evidence authority and feasibility (P2.10 and P0.8)

**What decision is needed:** Name the authorised institution/data custodian who
will approve the P2.10 owner-decision package (OD-01–OD-13) and the physical-sheet
study, **and** confirm whether the owner can perform the P0.8 two-phone /
two-printer captures. If not, explicitly record the gate as blocked or formally
defer it; do not treat synthetic or limited personal checks as physical evidence.

**Why records cannot answer:** all 13 ODs are `OPEN`; the collection release is
`BLOCKED`; no corpus exists; P0.8 has no captures (`originals/` empty). The
repository cannot manufacture institutional approval or device access.

**Alternatives/consequences:** physical validation is mandatory for M2/M3;
without it, the real-sheet gate and P3.5 calibration cannot be accepted. A waiver
would be a programme change and would keep the product at a restricted/preview
status.

**Does it block the first release?** **Yes for v1.0/M3**; no for the current static
preview.

---

### Q4 — D-020 licence route

**What decision is needed:** Choose a route for the js-aruco2 AForge.NET
LGPL-3.0 notice:

1. specialist legal review accepting the current package and source-distribution
   notice;
2. ship a trimmed source copy excluding `posit1.js`/`posit2.js`/`svd.js`; or
3. migrate to `@techstark/opencv-js` (Apache-2.0, 8–10 MB WASM) under the
   OpenCV.js trigger.

**Why records cannot answer:** the runtime build is clear of AForge POSIT code,
but the source package carries the LGPL notice. Legal interpretation and source-
distribution policy are external to the software; the current disposition is
**RETAIN_CONDITIONAL**, not legal clearance.

**Alternatives/consequences:** option 1 is least disruptive but requires legal
review; option 2 is a dependency/distribution change; option 3 increases bundle
size and architecture cost. No option is adopted automatically.

**Does it block the first release?** **Yes before v1.0 release/distribution**,
though not the current hosted preview.

---

### Not asked (already resolved or not owner-actionable)

- **P4.5 scope:** already accepted for the connected-stage scope (11/12/26;
  D-086); do not reopen.
- **P4.3 implementation:** P4.3-C is complete by record; owner *acceptance* is
  covered by Q2 (release scope).
- **P2.10 procedure/storage/gate:** corrected in Stages B2/B2.1/B3.x; the
  remaining P2.10 blocker is institutional approval and physical collection, not a
  source-control defect.
- **B5/B6:** the owner previously stated they cannot determine these; they remain
  Master Mind/owner input for the broader review, not a technical question for
  this Stage 1.
- **Phase 5/Q1.3:** deferred/not started; not part of the first release decision.

---

## 11. Recommended next activity

**Single next activity:** the owner should supply/confirm the authoritative
`ZEDU_MATURITY_DIRECTIVES_v1.md` (and, if available, the Zedeco Master Plan) and
answer Q1–Q4 above. Do not start Stage 2, modify code, change Firebase
configuration, or commit/push until those inputs are recorded.

---

*Report created read-only. No existing project file was modified, staged,
committed, deleted, moved or reset. No physical or real-device evidence was
invented.*
