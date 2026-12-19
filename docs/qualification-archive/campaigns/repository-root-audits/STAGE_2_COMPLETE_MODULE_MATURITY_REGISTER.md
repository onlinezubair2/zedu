# STAGE 2 — COMPLETE MODULE MATURITY REGISTER

- **Repository:** `onlinezubair2/zedu`
- **Local root:** `D:\REA cloned apps\evalBee v2`
- **Branch:** `main`
- **Baseline:** `d7a5ebff1bd004b2481164375dcff4b3953c75d9` (equal to `origin/main`)
- **Governing source:** `D:\REA cloned apps\Zedu Additional steps\ZEDU_MATURITY_DIRECTIVES_v1.md` (authoritative; outside the repository; prepared against `2f9fa20`, current baseline `d7a5ebf`)
- **Owner intent addendum:** `STAGE_1_OWNER_INTENT_RECONCILIATION_ADDENDUM.md`
- **Mode:** comprehensive read-only audit; no code, config, status, test, Firebase or Git change
- **Date:** 2026-12-15

## 0. Governing status set

This register uses **only** the status set required by
`ZEDU_MATURITY_DIRECTIVES_v1.md` §6, Stage 2:

| Status | Meaning |
|---|---|
| **VERIFIED** | The module’s claims are supported by current evidence within the stated scope. |
| **IMPLEMENTED — NOT FULLY VERIFIED** | Implemented and partly evidenced; material verification remains. |
| **LIMITED ACCEPTANCE** | A defined subset is accepted; the broader workflow is outside acceptance. |
| **EVIDENCE-BLOCKED** | Cannot be called mature until a real-world or dependent validation gate is met. |
| **DOCUMENT-CONFLICT** | Implementation/status claims and acceptance records disagree. |
| **DEFERRED** | Intentionally not approved for current implementation. |
| **NOT IMPLEMENTED** | Required capability is absent. |
| **UNKNOWN** | Evidence is unavailable; no conclusion is drawn. |

The evidence columns below record whether the basis is code, automated tests,
browser checks, owner acceptance or physical/device evidence. Automated tests are
never treated as physical or production proof.

---

## 1. Repository inventory

| Dimension | Finding | Class |
|---|---|---|
| Route registry | 27 route entries in `src/routes/index.js` | VERIFIED |
| Views | 28 files under `src/views/` | VERIFIED |
| Services | 75 files under `src/services/` | VERIFIED |
| Self-test suites | 95 `*-selftest.js` files | VERIFIED |
| Databases | `EvalBeeClone` v5; `EvalBeeRecords` v6 | VERIFIED |
| Runtime dependencies | 7: `exceljs`, `fflate`, `js-aruco2`, `jspdf`, `jsqr`, `pdfjs-dist`, `qrcode-generator` | VERIFIED |
| Dev dependencies | Vite, Vitest, jsdom, Playwright, Workbox, canvas, fake-indexeddb, ESLint, license-checker | VERIFIED |
| Firebase SDK in app | none; Hosting is static | VERIFIED |
| Scripts | 21 `scripts/*` including build, sheet audit, demo/report/delivery browser checks | VERIFIED |
| Recorded gate | 95 suites / 5,058 assertions; lint 0; 133 modules; build green (66 SW files, 3,066 KB) | VERIFIED BY RECORD |
| Linux CI | Last recorded GitHub Actions run `49276597852` is **pre-P4.3-C**: 91 suites / 4,902 assertions | VERIFIED / STALE for current suite |
| Deployment | `https://zedeco.web.app` returns 200; preview only | VERIFIED |

### 1.1 Service inventory (all 75 files)

```text
Academic/demo/data: academic-search, authorization, billing, branding-image,
demo-school-seed, iqra-pharmd-seed, import-students, student-template,
historical-snapshot, hash-util.

Answer keys: answer-key-csv, answer-key-import, answer-key-library,
answer-key-template, key-selection.

Sheets/printing: adm-sheet, adm-renderer, adm-reader, sheet-geometry,
sheet-renderer, sheet-templates, sheet-catalogue, sheet-pdf, sheet-intake,
standard-sheets, annual-stock, bubble-sheet-generation, metadata-geometry,
qr-decode.

Recognition: aruco-fiducials, corner-search, registration, homography,
thresholding, mark-confidence, hybrid-metric, capture-gates, omr-reader,
omr-worker, scan-decoder, scan-batch, batch-scan, batch-runner, pdf-intake,
bulk-intake.

Quick Scan/promotion: quick-scan-identity, quick-scan-promotion,
promotion-state, result-attachments, grade-scan.

Grading/analytics: scoring, ranking, results, item-analytics, topic-analytics,
audit-sample.

Reports/delivery: reports, report-model, report_charts, sheet-annotation,
result-card, delivery, delivery-html, delivery-relay, escape-html,
share-result, sis-export, review-export, download.

Exam production: exam-generation, question-import, question-docx-import,
question-paper-docx, question-template, generation-search.
```

---

## 2. Data stores, migrations and persistence

| Store family | Version / stores | Coverage | Evidence | Class |
|---|---|---|---|---|
| `EvalBeeClone` | v5; settings, classes, exams, keySets, results, sheetImages, reviewCrops, examTypes, questions, generations, generatedArtifacts | exams/keys/results/images/questions/generations | `src/db/evalbee-clone.js`; idb/backup/migration suites | VERIFIED |
| `EvalBeeRecords` | v6; teacher, sessions, subjects, templates, classes, students, enrolments, links, institutions, teachingAssignments, users, institutionMemberships, syllabi, syllabusVersions | register/institution/syllabus/link data | `src/db/evalbee-records.js`; records/register/syllabus suites | VERIFIED |
| Migration runner | Version-stamped, additive; export/re-import tests | both DBs | `src/db/migration-runner.js`; `idb-selftest`, `schema-drift-heal`, `backup-*` | VERIFIED |
| Backup/recovery | JSON backup v1; round-trip; attachment reconcile | both DBs | `src/db/backup.js`; `result-attachments.js`; D-023 | VERIFIED |
| Local persistence | IndexedDB; `navigator.storage.persist()` at init; quota surfaced | all local data | `src/main.js`, `src/app.js`, settings | VERIFIED |
| Cloud data store | none | n/a | no Firebase SDK/collections; static Hosting only | VERIFIED |
| Sync | none; desktop/mobile stores independent | n/a | bridge report; D-003/D-070 | VERIFIED |

**Status:** IMPLEMENTED — NOT FULLY VERIFIED for storage/migrations/backup; no
cloud or cross-device
synchronization exists or is claimed.

---

## 3. Capability register

| ID | Capability | Shipped entry points / primary implementation | Data/dependencies | Automated evidence (recorded) | Browser/manual/physical evidence | Limitations / recovery | Maturity |
|---|---|---|---|---|---|---|---|
| S2-01 | App shell, routing, navigation, settings | `src/app.js`, `src/main.js`, `src/routes/index.js`, `src/utils/router.js`, `src/ui/*`, `src/views/home-view.js`, `settings-view.js` | routes lazy-import views; settings in IndexedDB | `router-nav`, `views`, `ui-redesign`, `exam-detail-backlink` | Deployed Chromium routes `/`, `/results`, `/settings`, `/scan` render; no page errors | Route-level lazy loading; no server; settings token risk for relay | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-02 | PWA, service worker, offline shell, static hosting | `public/manifest.json`, `src/main.js`, `scripts/build-sw.mjs`, `firebase.json` | Workbox; static `dist/`; no data service | installability 13/13 (local offline subtest skipped) | Deployed SW active/controlling after reload; offline reload passed; **real iOS/Android install NOT RUN** | Static host only; cache headers minor conflict; mobile install unverified | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-03 | Storage, migrations, backup, reconcile | `src/db/*` | 2 IndexedDB DBs; v5/v6; JSON backup | idb, migration, backup, schema-drift, attachment/reconcile suites | Not manually exercised in Stage 2 | Additive migrations; backup freshness; no sync; local profile access is not a secrecy boundary | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-04 | Student register, classes, enrolments, imports, cohort | `views/register/*`, `import-students.js`, `seed.js`, `catalogue.js`, `iqra-pharmd-seed.js` | `EvalBeeRecords`; Pharm.D catalogue; Iqra cohort | register, import-students, student-template, iqra, records-templates | Demo UI 27/27 recorded; Iqra cohort seed recorded | Local-only; no secure multi-institution tenancy; import formats limited | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-05 | Exam creation, answer keys, key library | `views/exams/*`, `answer-key-*`, `key-selection.js` | `exams`/`keySets`; CSV | exam/key/import/key-library suites; browser class picker | Real UI flows recorded; no physical sheet proof | Key schema D-075; negative marking exam-level; legacy import tolerated | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-06 | Question bank, CSV/XLSX/DOCX import, review | `question-*`, `question-import`, `question-review-view.js` | `questions`; exceljs/fflate | 39 + 61 + 26 + 14 suite assertions recorded | Browser import/review recorded | PDF/DOC/images rejected; DOCX images warnings; Q1.3 AI deferred | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-07 | Rev4 exam generation (sets, DOCX, sheets, atomic save) | `exam-generation.js`, `question-paper-docx.js`, `bubble-sheet-generation.js`, `generation-search.js`, `exam-generate-view.js` | `generations`, `generatedArtifacts`, `questions` | generation/transaction/handoff/DOCX/bubble/search suites | **User-facing `/exams/generate` shows “Soon available”; generate action disabled** | **CONFLICT:** board G1.1–G1.7 done, but UI generation deferred (`docs/limitations.md`); services not exposed end-to-end | DOCUMENT-CONFLICT |
| S2-08 | Sheet geometry, ADM renderer, PDF, annual stock | `sheet-geometry`, `adm-*`, `sheet-*`, `standard-sheets`, `annual-stock`, `sheet-pdf` | Canvas2D/jsPDF; templates | geometry 116, renderer 119, standards 189, annual stock 97+; `check-sheet-print` 200/200 | Digital PDF/browser checks; `validate-adm`; **physical print/photograph NOT RUN** | P2.10 physical proof absent; ADM-only catalogue; annual stock generic | EVIDENCE-BLOCKED |
| S2-09 | ArUco registration, homography, occlusion/fallback | `aruco-fiducials`, `corner-search`, `registration`, `homography` | `js-aruco2`; D-020 conditional | adm-reader 32+71; registration/scan suites | Synthetic/digital; **real-device and physical corpus NOT RUN** | P0.8/P2.10 absent; D-020 source notice; legacy fallback | EVIDENCE-BLOCKED |
| S2-10 | Thresholding, confidence bands, mark reading | `thresholding`, `mark-confidence`, `hybrid-metric`, `ccimbgi` | Canvas2D | thresholding 47, mark-confidence 60, hybrid 21, ccimbgi 21 | Synthetic/digital; physical absent | Parameters provisional pending corpus; D-022/D-049 | EVIDENCE-BLOCKED |
| S2-11 | Review queue, audit sample, review export | `scan-review-view.js`, `review-export.js`, `audit-sample.js` | reviews/results; session-only audit | scan-review 13, review-export 70 | Browser review/export checks 22/22 recorded | Audit export is session-only; exports gate on complete | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-12 | Camera, batch, bulk PDF, Quick Scan, worker | `views/scan/*`, `quick-scan-view.js`, `scan-*`, `batch-*`, `pdf-intake`, `bulk-intake`, `omr-worker` | pdfjs-dist; IndexedDB; worker | batch 52, bulk, quick-scan 140+151, decoder 19 | Real UI with original digital PDFs 15/15, 750/750; **real phone captures/physical NOT RUN** | Session state not persisted; per-page failures reported; no sync | EVIDENCE-BLOCKED |
| S2-13 | Scoring, ranking, grades, item/topic analytics | `scoring`, `ranking`, `grade-scan`, `item-analytics`, `topic-analytics` | results/keySets | scoring/ranking/analytics suites | Analysis UI 63+6 recorded | Formulas documented/provisional where stated; no physical calibration | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-14 | Results, analysis, PDF/ZIP/CSV/Excel/JSON, annotated sheets | `views/results/*`, `reports.js`, `report-model`, `report_charts`, `sheet-annotation`, `result-card` | jsPDF/exceljs/fflate/canvas | reports 21, report-export 53, analysis 20/43, chart pixels 7/7 | Real UI PDFs/pages rendered; card/class PDF checks | `buildPerStudentPDFs` duplicate guard; no physical proof | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-15 | P4.3 student result delivery | `delivery.js`, `delivery-html.js`, `escape-html.js`, `delivery-relay.js`, `share-result.js`; results/student views | IndexedDB settings; fetch; no new deps | delivery 38, HTML 61, relay 50, share 21, UI 41, settings 24; browser 21/21 | Headless Chromium; **real mobile OS share and real institution endpoint NOT RUN** | Relay opt-in/disabled; token stored locally; CORS required; no owner acceptance record | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-16 | P4.4 SIS gradebook CSV | `sis-export.js`, Results view | CSV helper; register identities | sis service 79 + UI 27; real 15-row demo | Browser export recorded | Strict complete gate; class-scoped matching; no SIS API | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-17 | P4.5 Quick Scan promotion/attachments | `quick-scan-*`, `promotion-state`, `result-attachments`; Quick Scan/Results | `EvalBeeClone` + `EvalBeeRecords` links; reconcile | promotion 151, workflow 140, E2E; **owner accepted connected scope** | Connected-stage UI E2E recorded; full pack/batch/delivery outside scope | Session does not survive reload; full workflow not accepted | LIMITED ACCEPTANCE |
| S2-18 | Rev4 institution records, roles, billing disabled | `authorization.js`, `billing.js`, institution/syllabus stores | IndexedDB; service/UI only | authorization/user/syllabus/billing-disabled suites | Local UI only | **Not a security boundary** (D-070); no secure multi-tenant; billing disabled | LIMITED ACCEPTANCE |
| S2-19 | Demo school and Iqra cohort datasets | `demo-school-seed`, `iqra-pharmd-seed`, data files | IndexedDB; deterministic manifest | demo seeder 397; demo completion 42/42; UI 27/27 | Real demo UI recorded | Demonstration data, not product maturity; owner-supplied Iqra cohort | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-20 | UI/UX, responsive/theme, accessibility | `app.css`, `ui/*`, views, `ui-redesign` | presentation-only | ui-redesign 38, views 174 | Browser 360/768/dark checks recorded | No formal WCAG/accessibility audit; Results-row keyboard exception documented | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-21 | Security, privacy, authorization, licence | `authorization.js`, `delivery-relay.js`, `escape-html`, `trust-anchor-store`/corpus controls (external/governance) | local-only; js-aruco2 conditional | authorization 57, provenance 70, trust-anchor 59, adversarial 58 | No external telemetry; deployed static host | Local roles not security boundary; relay token risk; D-020 RETAIN_CONDITIONAL; CSP meta uses `name` not `http-equiv` (not enforced) | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-22 | Physical/device evidence and release gates | P0.8 external experiment; P2.10 corpus docs/gates; P3.5 harness | external captures; corpus gate; harness | synthetic self-check, owner workflow 27/27; corpus controls 218/232 | **P0.8 NOT RUN; P2.10 no corpus; P3.5 no release run** | All three block M2/M3; no fabricated evidence | EVIDENCE-BLOCKED |
| S2-23 | CI, regression, deployment | `tests/run-tests.mjs`, GitHub Actions, `firebase.json` | npm/Vite/Playwright; static host | 95/5,058 local recorded; Linux run 49276597852 pre-P4.3-C | Deployed URL 200; SW/offline checks | Current suite not re-run on Linux CI after P4.3-C/D1; root cache-header conflict | IMPLEMENTED — NOT FULLY VERIFIED |
| S2-24 | Phase 5: i18n Hindi, 300+ sheets, barcode, CNN, ICR, view sweep, S17 | `09-phase-5-reach-ml.md`; no shipped implementation | n/a | none | none | Deferred by design; do not start before foundation gates | DEFERRED |
| S2-25 | Q1.3 AI generation/tagging | no implemented provider path | requires approved backend | none | none | Deferred; needs separate backend/privacy decision | DEFERRED |
| S2-26 | Secure multi-institution/cross-device tenancy | not implemented; local roles/fixtures only | no backend; local IndexedDB | none | none | D-070 explicitly does not claim secure isolation; no sync | NOT IMPLEMENTED |

---

## 4. Dependencies and licence

| Dependency | Role | Licence/status | Class |
|---|---|---|---|
| `exceljs` | XLSX import/export | Allowed; in allow-list | VERIFIED |
| `fflate` | ZIP/DOCX OOXML | Allowed | VERIFIED |
| `js-aruco2` | ArUco detection | MIT metadata; bundled AForge.NET LGPL-3.0 notice; **D-020 RETAIN_CONDITIONAL** | CONDITIONAL |
| `jspdf` | PDF reports/cards | Allowed | VERIFIED |
| `jsqr` | QR decode | Apache-2.0 | VERIFIED |
| `pdfjs-dist` | PDF intake | Apache-2.0 | VERIFIED |
| `qrcode-generator` | QR render | MIT | VERIFIED |
| Dev: Vite/Vitest/jsdom/Playwright/Workbox/canvas/fake-indexeddb/ESLint/license-checker | Build/test only | Allowed dev tooling | VERIFIED |
| Firebase SDK | not used | static Hosting only | VERIFIED |

`npm run check-licenses` records 662 components within the allow-list, but it
reads package metadata and does not detect the bundled AForge notice. No
dependency change is authorized by this audit.

---

## 5. Security and privacy boundaries

| Area | Finding | Class |
|---|---|---|
| Local-first | D-003/D-070; IndexedDB local; no telemetry/account/cloud data service | VERIFIED |
| Firebase | Static Hosting only; no Firestore/Auth/Storage/Functions/analytics; live URL 200 | VERIFIED |
| Local roles | `authorization.js` enforces service/UI rules only; not a security boundary | VERIFIED |
| Delivery relay | Opt-in, disabled by default, HTTPS-only, confirmation, token stored in IndexedDB with stated risk, CORS required | VERIFIED |
| HTML escaping | `escapeHtml`/`safeJsonEmbed`; hostile-name tests | VERIFIED |
| P0.8/P2.10 data | External/owner-controlled; no real corpus in repo; no personal data committed | VERIFIED |
| CSP | HTML meta uses `name="content-security-policy"` rather than `http-equiv`; browsers do not enforce it | CONFLICT / limitation |
| Device/mobile | Real phone install/offline not tested; desktop/mobile IndexedDB independent | UNKNOWN |
| Licence | D-020 source notice unresolved; runtime bundle clear of AForge POSIT | CONDITIONAL |

---

## 6. Failure recovery and resilience

| Mechanism | Finding | Class |
|---|---|---|
| Migration/backup | Additive migrations; backup round-trip; schema-drift heal | VERIFIED |
| Cross-DB attachments | Two-step write + reconcile; `pending-attachments` recovery | VERIFIED |
| Batch/PDF intake | Per-file/page failure list; failed page does not abort batch | VERIFIED |
| Review gating | Exports blocked on `pending-review`; single gate helper | VERIFIED |
| Delivery | Duplicate filenames abort; relay no automatic retry; non-2xx/timeout fail | VERIFIED |
| PWA | Deployed SW controlling; offline reload passed in Chromium | VERIFIED |
| Quick Scan session | In-memory session does not survive reload; attachment-only recovery | VERIFIED (accepted limitation) |
| Trust anchor/corpus | Fail-closed controls; external provisioning/governance | VERIFIED |
| Device/physical | No recovered/failed real capture evidence | UNKNOWN |

---

## 7. Limitations carried forward

- P0.8 real iOS/Android captures absent; dictionary not frozen.
- P2.10 physical corpus/OD approvals absent; release checklist `BLOCKED`.
- P3.5 calibration/release gate absent.
- D-020 source/legal notice unresolved.
- P4.3 delivery real mobile/institution endpoint untested; no owner acceptance record.
- Rev4 generation services exist but the user-facing action is deferred.
- Phase 5 and Q1.3 are deferred by design.
- Secure multi-institution tenancy not implemented (D-070).
- PWA real-device install/offline not tested.
- Linux CI evidence is pre-P4.3-C; current suite is local-only.
- `docs/CHECKS.md` build row (64 SW/3,045 KB) conflicts with current 66/3,066 KB.
- Historical `PROJECT_AUDIT_STAGE0.md`/`STAGE_1_2`/`STAGE_A` remain stale; not modified.

---

## 8. Register conclusion

The product is broadly implemented and synthetically/browser verified across the
local OMR and exam-management workflow. Most modules are **IMPLEMENTED — NOT FULLY
VERIFIED**; the physical recognition modules are **EVIDENCE-BLOCKED**; P4.5 is
**LIMITED ACCEPTANCE**; Phase 5 and Q1.3 are **DEFERRED**; the Rev4 generation UI
is **DOCUMENT-CONFLICT**; secure multi-institution tenancy is **NOT IMPLEMENTED**.
No module is **VERIFIED** for the core physical/release claim. The strict local
v1.0/M3 release remains blocked by P0.8, P2.10 and P3.5; D-020 remains a
pre-v1.0 licence condition.

This register is evidence classification, not a release acceptance or a
replacement for the programme's M0–M5 milestone gates.



