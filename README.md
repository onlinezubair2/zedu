# EvalBee Clone - Greenfield Build Programme (Execution Package)

A self-tracking, markdown-native execution package for building **EvalBee Clone from scratch**: a local-first, browser-based OMR exam evaluation app (register students -> create exams -> print OMR sheets -> scan with camera or PDF -> auto-grade -> reports and rankings - no server, no account, no cloud).

- 6 phases (0 Foundation - 5 Reach and ML), **40 work items**, 16 working sprints plus 2 buffer sprints (S11B before the v1.0 gate, S17 after v1.2); 1 sprint = 1-2 weeks of solo development, with four two-week sprints (S2, S6, S10, S11)
- Every work item is a self-contained spec: objective, exact parameters, target files, acceptance criteria
- Full predecessor parity (10 question types, multi-set keys, negative marking, partial credit, ranking, analysis, exports, student register, batch + quick scan) **plus** the improved recognition architecture designed in from day one (confidence layer with review queue, ArUco fiducials, input-aware thresholding, capture gates)
- First release: **v1.0 at the robustness gate** (end of Sprint 11B, after the real-sheet corpus gate); institutional (v1.1) and reach/ML (v1.2) follow as minors
- `PROGRESS.md` is the single source of truth for project state - updated at the end of every work session

---

## 1. New session? Bootstrap in 3 steps

1. **Read this file** (ground rules and definition of done - short, read it every session).
2. **Read `PROGRESS.md`** - the Status Snapshot at the top states exactly where the build stands and the next action.
3. **Read `PROJECT_RULES.md`** for the permanent AI-led image-testing policy and evidence-class rules.
4. **Open only the spec file named for the current work item** (see the Work Item Board in PROGRESS.md). Do not read the whole `plan/` folder; each work item is self-contained.

Then: implement, run the validation commands, and update `PROGRESS.md` before ending the session (rules in the Update Protocol there).

Copy-paste prompt for a brand-new chat:

```text
You are the implementation AI for the EvalBee Clone greenfield build.
1. Read README.md fully.
2. Read PROGRESS.md - the Status Snapshot and the Update Protocol.
3. Read PROJECT_RULES.md - the permanent AI-led image-testing policy.
4. Continue the build from "Next action".
Work one work item at a time. Follow every ground rule in README.md and PROJECT_RULES.md.
Before ending the session, update PROGRESS.md (board, checklist, snapshot,
session log) and record any new architectural decision in DECISIONS.md.
```

## 2. What is being built and how

EvalBee Clone is built fresh in this programme, but not blind: it reproduces the complete feature inventory of the predecessor application (documented in the source Project Context) and incorporates every target of the predecessor's improvement plan as day-one architecture instead of retrofit. Two source insights drive the design:

1. **Classical first, ML last:** a well-engineered classical OMR pipeline reaches 99.95 percent per-mark accuracy on 564,040 marks - so accuracy is won with fiducials, thresholding, dual cross-checks, and confidence routing; machine learning appears only in the final phase, as a 3 MB classifier on review-queue crops only.
2. **Never silently resolve an ambiguous mark:** every ambiguous read (erasure residue, partial fills, double marks) is routed to a human review queue; exports are gated on review completion.

Tech stack (fixed): vanilla ES modules + Vite, Vitest (jsdom), two IndexedDB databases with a real migration runner, pure Canvas2D recognition, Workbox-generated service worker. Details and module map: `plan/03-architecture-blueprint.md`.

## 3. Repository map

```text
evalbee-build-plan/
├── README.md                                  ← you are here (bootstrap + ground rules)
├── PROJECT_RULES.md                           ← permanent AI-led image-testing and evidence policy
├── PROGRESS.md                                ← PROJECT STATE: snapshot, board, checklists, session log
├── DECISIONS.md                               ← decision log (pre-seeded ADRs + template)
└── plan/                                      ← the programme, one file per chapter
    ├── 01-programme-overview.md               ← goals, strategy, release plan, programme shape
    ├── 02-product-definition.md               ← feature inventory, pipeline map, benchmark anchors
    ├── 03-architecture-blueprint.md           ← stack, module map, data model, conventions
    ├── 04-phase-0-foundation.md               ← specs P0.1-P0.8 (Sprints 1-2; spike P0.8 in S1)
    ├── 05-phase-1-core-grading.md             ← specs P1.1-P1.6 (Sprints 3-5)
    ├── 06-phase-2-sheet-recognition.md        ← specs P2.1-P2.10 (Sprints 6-9; P2.10 real-sheet corpus)
    ├── 07-phase-3-robustness.md               ← specs P3.1-P3.5 (Sprints 10-11) and the S11B buffer (`plan/07` §7.6) → v1.0
    ├── 08-phase-4-institutional.md            ← specs P4.1-P4.5 (Sprints 12-13) → v1.1
    ├── 09-phase-5-reach-ml.md                 ← specs P5.1-P5.6 + buffer sprint (Sprints 14-17) → v1.2
    ├── 10-roadmap-milestones.md               ← sprint plan, milestone gates, verification protocol
    ├── 11-risk-register.md                    ← licensing, bundle, browser, scope/trigger risks
    ├── 12-success-metrics.md                  ← metrics by milestone
    ├── appendix-a-parameter-reference.md      ← every constant: value, module, source
    ├── appendix-b-component-matrix.md         ← components: license, size, phase
    ├── appendix-c-source-mapping.md           ← where every work item comes from
    └── 13-review-remediation.md               ← audit response register (revision 1): every finding, its fix, its decision record
```

Two logs live in two places, deliberately: **this package's** session state is `PROGRESS.md` (project tracker); the **application repo** being built carries its own `Work_Log.md` (append-only engineering log, required by the conventions in `plan/03` §3.4) - update both, each in its own place.

## 4. Ground rules (non-negotiable)

1. **Local-first posture.** No account, no cloud, no telemetry. The only permitted off-device feature is the explicitly opt-in, disabled-by-default SMTP hook (P4.3).
2. **License policy.** Only MIT / Apache-2.0 / BSD components may be vendored or depended on; AGPL, GPL, unlicensed, and proprietary are excluded (register: `plan/11` §11.1). The licence audit (`npm run check-licenses`) reads the full transitive tree. `js-aruco2` is accepted provisionally: its LICENSE is read and its vendored tree scanned in the P0.8 spike. **The P0.8 deep audit found bundled AForge.NET LGPL-3.0 text in the package LICENSE. The AForge-derived POSIT files are not imported and are absent from the production bundle, so the runtime build is clear; the source package still carries the notice. Disposition: RETAIN_CONDITIONAL (D-089) — retain with the complete notice and obtain specialist legal review or ship a trimmed source distribution before v1.0. No dependency or policy change was made.**
3. **The validation gate runs every session that touches code.** `npm test`, `npm run check`, `npm run lint`; sheet-touching sprints add `npm run check-sheet-print`; recognition changes add the OMR fixture regression; release gates add the robustness harness, the real-sheet corpus gate (from P2.10), the installability checks (D-031), and `npm run check-licenses` whenever dependencies change. Counts live in PROGRESS.md - they grow with the codebase and never silently shrink.
4. **Schema changes are additive only**, through the migration runner, each with an export/re-import round-trip test. Schema v1 already includes the confidence fields - never invent a backfill.
5. **Conventions are binding** (`plan/03` §3.4): `textContent` only; views extend `View`; mutations through `app.js` only; route-level dynamic imports; 6-digit right-justified rolls; CSV conventions (BOM, CRLF, quoted commas); `roundMarks()` x 1e6; relative paths; UI strings only through `t()`.
6. **Calibrate, do not guess.** Parameters marked *calibrate* in Appendix A get their final value from the fixture set and harness, written back into Appendix A.
7. **Milestones block, never degrade.** A missed gate re-sequences work inside the next sprint; nothing ships half-finished. Deferred capabilities start only on their written triggers (`plan/11` §11.5).
8. **One work item at a time**, per its spec. Spec deviations are recorded in DECISIONS.md, never made silently.
9. **Execution model (D-030).** The AI designs, reviews and maintains the documents. The human runs every command in PowerShell (`pwsh`) from the project folder and returns the AI Feedback Summary defined in `plan/10` §10.5; the AI never needs full terminal logs and returns changed files in full. **Exception (PROJECT_RULES.md):** the AI may directly create and run disposable, isolated, non-production image-test fixtures, validators, test scripts and diagnostics. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push still require owner authorization.
10. **AI-led image testing (PROJECT_RULES.md).** Test preparation, fixture generation, input validation, safe test execution, diagnosis and evidence separation are AI responsibilities. Synthetic (`SYNTHETIC_TEST`), digital-reference (`DIGITAL_REFERENCE_TEST`) and physical-device (`PHYSICAL_DEVICE_TEST`) evidence must never be combined into one accuracy claim. Do not ask the owner to do routine technical test preparation.

## 5. Definition of Done (per work item)

A work item is Done only when all of the following hold:

- Every acceptance checkbox for the item in `PROGRESS.md` is ticked, each against objective evidence (a green command, a passing test, a measured number).
- The item's own test suites exist and the full validation gate is green.
- The board row in PROGRESS.md shows `done` with the date; the session log has an entry; the app repo's Work_Log.md has the engineering entry.
- Calibrated parameters are written into Appendix A; architectural choices are logged in DECISIONS.md.
- For recognition items: the numbers are recorded in Work_Log and, from P2.10 onward, also measured on the real-sheet corpus wherever the item changes a decision.

## 6. Working across chats (free-tier friendly)

| Session type | Files to load | Approx. size |
| --- | --- | --- |
| Any session | README.md + PROGRESS.md (current item's board row + checklist) | small |
| Implementation session | + the one phase spec file containing the current item | one chapter |
| Calibration / parameters | + plan/appendix-a-parameter-reference.md | small |
| Planning a sprint | + plan/10-roadmap-milestones.md | medium |

Upload this folder (or the zip) at the start of a chat, paste the bootstrap prompt from Section 1, and the session continues seamlessly from the recorded state. `PROGRESS.md` is carried forward with edits every session. `DECISIONS.md` is only appended to, and Appendix A is edited only when a parameter is calibrated (with a DECISIONS record). Everything else is read-only reference. The update rules are in PROGRESS.md §2.

## 7. Provenance

This programme consolidates four inputs: the predecessor application's Project Context (v1.0.0 feature inventory, conventions, and fixture methodology), the OMR Competitive Gap Analysis, the OMR Recognition Accuracy Deep-Dive, and the predecessor's improvement plan (whose architecture targets - confidence bands, ArUco registration, thresholding, capture gates - are built in here from day one rather than retrofitted). Full mapping: `plan/appendix-c-source-mapping.md`. The predecessor's own execution package (`evalbee-improvement-plan/`) is superseded by this one and kept only as research reference.
Revision 1 (2026-11-29) applies an external review of revision 0. Every finding, its resolution and the files it touches are listed in `plan/13-review-remediation.md`; the decisions it introduced are D-019 to D-035 in DECISIONS.md.

---

## For reviewers / audit

This repository contains two things: the **build programme** above, and the
**app itself** (the thing being built). The following describes the app.

**What it is.** `evalbee-clone` — a local-first, browser-based OMR exam
evaluation app. Register students/classes/subjects → create exams and answer
keys → print OMR sheets → scan them (camera or PDF, with ArUco-fiducial
registration) → auto-grade → reports, rankings and exports. No server, no
account, no cloud. Data lives in two IndexedDB databases. Runs at
http://localhost:5173/.

**Intended users.** Teachers and examiners at schools, tutoring centres and
exam bodies; a health/pharmacy faculty needs structured academic context
(courses, semesters, question analytics).

**Main features.** Full OMR pipeline (10 question types), multiple set keys,
negative marking, partial credit, ranking, item analytics, exports (PDF/Excel),
student register, batch + quick scan, and a review queue for ambiguous reads.
Student result delivery includes a manifest CSV paired with the per-student PDF
ZIP, browser-native Web Share with a download fallback, single-file offline HTML
result cards, and an opt-in D-033 HTTPS institutional relay. Sheet templates:
ADM S50 / S100 / S150 / S200.

**Exam-production module (Rev4, plan file `14`).** On top of the OMR app:
multi-user + institution schema and syllabus versioning; a question bank with
CSV/XLSX/DOCX import and teacher review/approval; deterministic scrambled sets
(01–99, one TEST ID, per-set seed); DOCX question papers; one bubble sheet per
set with opt-in QR; native answer-key handoff; and atomic, immutable generated
exams. **Local-only, no backend** (D-070): AI generation/tagging (Q1.3) and
billing are intentionally not active. See
`docs/limitations.md`.

**Night 01 application audit (18/12/26).** ZEDU-NIGHT-01 completed an
application-wide audit and two correctness repairs: backup restore now replaces
store contents instead of merging stale rows, and the offline result card derives
breakdown statistics from persisted `outcome` rows. `/register/class` route
metadata and ordinary-screen terminology were corrected. Final validation: 96
self-test suites, `check`, `lint`, `build` and browser `verify` green; responsive
audit 72 route/viewport cases with zero horizontal overflow. Release
classification: `APPLICATION REPAIRS COMPLETE — VALIDATION INCOMPLETE`.
Populated mobile review, large/corrupt restore, full offline matrix, desktop
export reopen and physical OMR remain open. Evidence:
`D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\`. P0.21 evidence is
preserved; ADM-X50-v3 is not integrated.

**Tech stack.** Vanilla ES modules + Vite, Vitest (jsdom), two IndexedDB
databases with a real migration runner, Canvas2D recognition, Workbox-generated
service worker. Vendored dependency `js-aruco2` lives in `package/`.

**Setup and run.**
```bash
npm install        # install dependencies (lock file: package-lock.json)
npm run dev        # http://localhost:5173/  (development)
npm run build      # production build -> dist/ + service worker
npm run preview    # serve the production build
npm test           # run all self-test suites
```
No environment variables are required (local-first). See `.env.example` for the
opt-in SMTP hook placeholders.

**Folder layout.**
```text
src/            app source
  views/        one file per screen (router: src/routes/index.js); exams/ has
                import, review and generate views for the Rev4 module
  services/     OMR pipeline + Rev4 exam-generation (generation, DOCX, bubble
                sheets, question import, authorization, billing, search)
  db/           two IndexedDB DBs, migration runner, backup, seed, roll
                (EvalBeeClone v5, EvalBeeRecords v5)
  utils/        router, i18n, branding, helpers, question-schema
  routes/       route registry (dynamic import loaders)
tests/          self-test suites (node tests/run-tests.mjs) + vitest config
scripts/        dev/build tooling (service-worker build, sheet audit, export)
stubs/          service-worker stub
public/         static assets + manifest.json
package/        vendored js-aruco2 (scan LICENSE.txt)
docs/           CHECKS.md, limitations.md, screenshots/, omr-maps/, notes
14-exam-platform-v3-integration-plan.md   Rev4 programme spec (plan file 14)
PROJECT_AUDIT_STAGE0.md                    current historical-audit baseline
```

**Current status.** v0.0.0. ADM bubble-sheet family complete and verified;
Rev4 exam-production module implemented (G0, I0.1–I0.3, S1, Q1.1/Q1.2/Q1.4,
G1.1–G1.6, B1, G1.7). The **UI/UX redesign** (D-076) is applied: design tokens,
route-family active navigation, an exam workflow bar, consistent screen styling,
light/dark refinement, responsive layout and keyboard focus. The answer key is
simplified to `set,QNo,answer,testId` (MCQ_4 only; D-075) and negative marking is
an exam-level setting. Exam creation can optionally select an existing register
class; legacy/custom class IDs remain editable. The Review Queue exports a
complete-only, session-only review audit JSON (`review-queue-export`). The Sheets
tab is a blank-sheet catalogue (ADM only, D-074).
Quick Scan (D-077) has a compact, collapsible answer-key grid and accepts multiple
images and multi-page PDFs (pdfjs-dist, Apache-2.0) in one session with progress and
per-page failure reporting. The S50 `decode-error` report is closed: the D-078 fix
was re-verified on the original 15 S50 PDFs (15/15 decoded, 750/750 answers against
ground truth) and through the actual Quick Scan UI (2/2 sheets: roll 92361 -> 48/50,
roll 68579 -> 47/50, 0 failures). These are digital PDFs; physical print→photo
validation (P2.10) remains an owner task. Quick Scan now has two clear answer-key
cards (Prepare / Upload), automatic import on file selection, no redundant key
export/filename/view-edit controls, and explicit session-summary loading/empty/ready/
error states; Scan Sheets no longer stays on `Loading…`. Question-paper generation
is deferred ("Soon available"). All gates green:
**95 self-test suites / 5,058 assertions on Windows (P4.3-C); GitHub Actions run 49276597852 remains the last Linux run (91 suites / 4,902 assertions, corpus 232 with all five symlink tests, B3.11 57, B3.13 56, pre-P4.3-C)**, lint clean, 133 modules, build green,
662 licences re-verified (2026-12-14) — see `docs/CHECKS.md`. Q1.3 (AI) deferred (needs a backend).

**Stage 3 P2.10 corpus readiness audit (15/12/26).** Read-only audit complete:
**P2.10 remains NOT READY / UNVERIFIED** with **0/60 physical images** (core
0/40, degraded photocopy 0/10, degraded tilted 0/10), no physical manifest or
labels, all 13 ODs `OPEN`, and `COLLECTION RELEASE: BLOCKED`. The 60-image
synthetic corpus and 37 digital worked-exam files are not physical evidence.
`npm run corpus-gate` failed closed with `CORPUS_DIR_REQUIRED`; the in-repo
synthetic corpus was rejected with `CORPUS_DIR_INSIDE_REPO`. See
`STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md` and
`STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.

**P2.10 corpus status.** Stage B2 corrected the physical-corpus procedure,
storage/privacy safeguards, and automated gate: 40 core + 20 degraded
photographs, external storage outside the repository, independent double
labelling, third-person adjudication, a SHA-256 manifest, and one copier for all
ten degraded photocopies. Stage B3.0 added the readiness checklist and owner
decision register. Stage B3.1 found two blocking measurement defects in the
actual source (F-01 truth completeness/token validation; F-02 unread questions
excluded from the accuracy denominator) and medium findings (symlink handling,
identifier normalisation, test coverage). Stage B3.2 corrected those defects and
added executable regression coverage; Stage B3.3 verified the controls on
Windows and Linux, executed the five symlink tests successfully, and recorded a
green GitHub Actions run (`49128968387`, commit `5861aff`). Stage B3.4 prepared
the institutional governance approval package. Stage B3.6 added an isolated
synthetic governance/corpus simulation; Stage B3.7 added explicit
`evidenceClass` separation: the production gate requires `physical_validation`
and rejects `synthetic_test` independently of filesystem location, while the
synthetic runner requires `synthetic_test`. Stage B3.8 added adversarial tests
and independent synthetic-fingerprint, image-marker, dimension, synthetic
governance-record and mixed-class checks. Automated checks cannot prove
physical origin; a fully re-encoded/upscaled synthetic image with markers
stripped remains a documented limitation and requires human provenance
verification. Stage B3.9 added the explicit human provenance-review boundary:
a technical preflight pass is not physical validation; an independent review
tied to the exact manifest/image hashes, followed by genuine institutional
approval, is required. Stage B3.10 found that the exported acceptance API
trusted a caller-supplied institutional object. Stage B3.11 corrected that
bypass: production acceptance now requires an Ed25519 authorization verified
against a separately provisioned trust anchor and bound to the exact dataset,
manifest, fingerprint, P2.10 scope and governance document hashes. Stage B3.12
audited that design and found F-01: on default Windows ACLs an unprivileged user
could create or redirect `C:\ProgramData\ZEDU`, and the reader did not verify
ownership, ACLs, reparse points or key-file integrity. Stage B3.13 added the
secure trust-anchor store and an explicit elevated provisioning/rotation/
revocation procedure; the reader now rejects user-owned, weak-ACL, symlink,
junction and reparse trust directories, key-file replacement/modification and
unexpected entries, and verifies a SHA-256 sidecar and provisioning metadata.
The unprivileged substitution path is rejected in executable tests; CI/Linux is
green (GitHub Actions run 49276597852), while a real elevated provisioning run
remains the outstanding evidence gap. No genuine production trust anchor exists yet, so production authorization
is unavailable and physical acceptance is blocked. The software cannot
authenticate reviewer identity, signatures or physical origin. **All OD-01 to OD-13 remain OPEN;
`tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` is `COLLECTION
RELEASE: BLOCKED`. No physical corpus has been collected or accepted, and
collection is not authorised. P2.10 physical validation remains incomplete,
P3.5 remains blocked and M3 has not been released.** The Stage 3 read-only
audit (15/12/26) confirmed 0/60 physical images and no physical
manifest/labels/provenance; synthetic and digital files are not substitutes. See
`tests/corpus/P2.10_PROCEDURE.md`,
`tests/corpus/P2.10_COLLECTION_READINESS.md`,
`tests/corpus/P2.10_OWNER_DECISIONS.md`,
`tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`,
`tests/corpus/TRUST_ANCHOR_PROVISIONING.md`, and the reports
`STAGE_B2_IMPLEMENTATION_REPORT.md`,
`STAGE_B2_1_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_0_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`,
`STAGE_B3_2_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md`,
`STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md`,
`STAGE_B3_5_FINAL_ASSURANCE_REPORT.md`,
`STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md`,
`STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md`,
`STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md`,
`STAGE_B3_9_HUMAN_PROVENANCE_CONTROL_REPORT.md`,
`STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md`,
`STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md`,
`STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`,
`STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md`,
`STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`, and
`STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.

**Current audit and maturity work.** Stage 0 baseline, Stage 1.2 owner answers and
historical reconstruction, and Stage A requirements reconciliation are complete.
Stage B2 and B2.1 corrected the P2.10 procedure, storage/privacy safeguards,
copier rule and automated corpus gate. Stage B3.0 prepared the readiness package
and owner decision register. Stage B3.1 audited the source and found F-01/F-02
plus medium findings. Stage B3.2 corrected the source defects and expanded the
tests; Stage B3.3 verified Linux symlink execution, scoring edge cases and
synthetic recognition-to-scoring integration, and recorded a green GitHub
Actions run. Stage B3.4 prepared the institutional approval package and
fail-closed release checklist. Stage B3.5 reconciled the repository status and
report filenames. Stage B3.6 added an isolated synthetic governance/corpus
simulation. Stage B3.7 added explicit `evidenceClass` separation and verified
the five symlink tests on Linux. Stage B3.8 adversarially tested synthetic
tampering, added fingerprint/marker/dimension/governance-record controls, and
documented the residual limits of automated physical-origin verification.
Stage B3.9 added the human provenance-review boundary and the seven-state
acceptance chain; technical preflight can only produce physical acceptance
after an independent hash-bound review and genuine institutional approval.
Stage B3.10 found a critical caller-forged institutional-authorization bypass
in the exported acceptance API. Stage B3.11 replaced that trust boundary with
an Ed25519 authorization verified against a separately provisioned trust
anchor, bound to the exact dataset, manifest, fingerprint, P2.10 scope and
governance document hashes. Stage B3.12 confirmed the cryptographic controls
but identified the Windows trust-anchor ACL/reparse/path-substitution gap
(B3.12 CONDITIONAL). Stage B3.13 implemented the secure trust-anchor store,
administrator-owned protected ACL and explicit elevated provisioning procedure,
and verified rejection of user-owned/weak-ACL/reparse trust directories and
key-file replacement in executable tests (B3.13 CONDITIONAL; CI/Linux is green,
and a real elevated provisioning run remains pending). No genuine production
trust anchor exists, so production authorization is unavailable and physical
acceptance remains impossible. Physical P2.10 collection has not started and
remains blocked on institutional approvals. Reports:
`PROJECT_AUDIT_STAGE0.md`,
`STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`,
`STAGE_A_REQUIREMENTS_EVIDENCE_RECONCILIATION.md`,
`STAGE_B2_IMPLEMENTATION_REPORT.md`,
`STAGE_B2_1_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_0_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`,
`STAGE_B3_2_IMPLEMENTATION_REPORT.md`,
`STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md`,
`STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md`,
`STAGE_B3_5_FINAL_ASSURANCE_REPORT.md`,
`STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md`,
`STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md`,
`STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md`,
`STAGE_B3_9_HUMAN_PROVENANCE_CONTROL_REPORT.md`,
`STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md`,
`STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md`,
`STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`,
`STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md`,
`STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`, and
`STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`. The final maturity
reconciliation is `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md`
with the execution order in `ZEDU_MATURITY_CLOSURE_ROADMAP.md`. The P0.8
preparation and licence finding are in
`STAGE_D1_P0_8_REAL_DEVICE_SPIKE_REPORT.md`. The owner workflow and refined
D-020 disposition are in `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`.
Stage 3 added the read-only P2.10 corpus readiness audit and evidence inventory;
it confirmed 0/60 physical images, 13/13 ODs `OPEN`, and collection `BLOCKED`,
and classified the synthetic corpus and digital worked-exam files as ineligible.

**Mobile deployment (temporary bridge).** Firebase Hosting is **live** at **https://zedeco.web.app** (also `https://zedeco.firebaseapp.com`) under account `onlinezubair2@gmail.com`, project `zedu` / `zedeco` / `318916441985`, site `zedeco`. The site was empty before deployment; `mcqs-exam` ("MCQ Projector") was not touched. No Firestore, Auth, Storage, Functions or analytics is used. PWA/service-worker and offline reload were verified in headless Chromium; **real iOS Safari / Android Chrome testing and install remain an owner action**. Desktop and mobile IndexedDB are independent.

**Known issues / gaps.** Physical print→photo corpus (P2.10) and the real-device
spike (P0.8) are owner tasks. P0.8 is **prepared but CONDITIONAL**: the throwaway
experiment is at `D:\REA cloned apps\spikes\p0-8` with a double-click owner
workflow (`START-P0-8.cmd`); synthetic software checks and the workflow validation
pass, but no iOS Safari or Android Chrome capture exists yet. The D-020 deep audit
found the AForge-derived POSIT files are unused and absent from the production
bundle, while the source package still carries the AForge.NET **LGPL-3.0** notice;
disposition **RETAIN_CONDITIONAL** — retain with the complete notice and obtain
specialist legal review or a trimmed source distribution before v1.0.
P4.3 student-result delivery is complete (manifest +
ZIP, Web Share with fallback, offline HTML card, opt-in HTTPS relay); real mobile
OS share-sheet behaviour and a real institution endpoint/CORS setup are outside
repository coverage, and the relay token is stored in IndexedDB by design and is
rotateable. The B3.1 F-01/F-02 gate defects were corrected in
B3.2 and verified in B3.3. B3.13 closed the Windows trust-anchor ACL/reparse
gap; the Stage 3 P2.10 audit (15/12/26) found 0/60 physical images and no
physical manifest, labels or provenance. The remaining P2.10 blocker is the
institutional approval package, a
genuine separately provisioned production Ed25519 trust anchor (plus a real
elevated provisioning run of the B3.13 procedure; CI/Linux is green in run
49276597852), and physical collection, not a known source defect. All
OD-01 to OD-13 remain `OPEN` and the collection release checklist remains
`BLOCKED`. Baseline/final UI screenshots (360/1440 px, both themes) are an
owner-run Playwright task. Question-paper generation (MCQ+True/False) is
deferred. Pre-existing >500 kB chunk warning. TEST-P16-01 added direct
`buildCSV`/`buildCombinedPDF` coverage and a browser pixel test. See
`docs/limitations.md`.
