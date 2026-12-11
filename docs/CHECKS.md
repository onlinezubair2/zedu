# Check Log — EvalBee (evalbee-clone)

Results of the standard validation gates. Commands run from the project root
using PowerShell (`pwsh`) on Windows (Node, Vite 5).

> The project uses hand-written self-test **suites** in `tests/`
> (run through `node tests/run-tests.mjs`), NOT the Vitest `*.test.js` matcher.
> `test:unit` intentionally matches no files (see below).

## Summary (last verified 2026-12-12, post TEST-P16-01, Stage B2/B2.1 corpus-gate correction, Stage B3.0 readiness and Stage B3.1 audit)

| Check | Command | Result |
| --- | --- | --- |
| Self-test suites | `npm test` | **Green — 85 suites / 4277 assertions, 0 failed** |
| Static checks (imports/exports) | `npm run check` | **Green — 131 modules resolve, 7 bare imports declared, 7 runtime deps used** |
| ESLint | `npm run lint` | **Green — 0 errors, 0 warnings** |
| Production build | `npm run build` | **Green** (pre-existing >500 kB chunk warning; SW caches 64 files, ~3045 KB) |
| License audit | `npm run check-licenses` | **Green — 662 components within the allowed set** (last recorded; not rerun by TEST-P16-01) |
| Combined-report chart pixels | `node scripts/verify-report-charts.mjs` | **Green — 7/7 checks** (real Canvas2D chart, embedded JPEG, pdf.js region sampling, blank control) |
| P2.10 corpus contract | `node tests/corpus-gate-selftest.js` | **Green — 44 assertions** (synthetic manifests; one-image, coverage, labels, adjudication, checksum, inside-repo and single-copier enforcement; valid synthetic pass). **Stage B3.1 audit: this suite passes but does not execute `scoreImage`; the independent audit found blocking F-01/F-02 defects, so this row is not gate acceptance** |
| Quick Scan real-sheet acceptance | `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder <pdf folder>` | **Green — 15/15 original S50 PDFs decoded, 750/750 answers, UI 2/2 (48/50, 47/50)** |
| Quick Scan UI redesign (Playwright) | `/quick-scan`, `/scan?examId=` | **Green — Prepare/Upload split, auto-import + validation, save/edit/duplicate, empty/ready/error summary, 360/768 no overflow, dark theme** |
| Class-aware exam creation (Playwright) | `/exams/create`, `/exams/edit` | **Green — 34/34 checks** (optional class selection, readable labels, edit prefill, clear, legacy/custom ID, assignment prefill/clear/precedence) |
| Review Queue audit export (Playwright) | `/scan/review` | **Green — 22/22 checks** (real `review-exam-1-92361.json` download, valid JSON, review summary, complete-only block, no page errors) |
| Sheet-preset audit | `npm run check-sheet-print` | **Green — 200/200 checks** |
| ADM template validation | `npm run validate-adm` | PASS on all 4 templates (geometry, PDF, QR, markers, map, render→scan→score round-trips) |
| PWA installability | `npm run test:installability` | Green (13 passed; offline-reload sub-test skipped — Playwright limitation) |
| Vitest unit matcher | `npm run test:unit` | **Green — 1 file / 3 tests PASS** (pure core smoke; main suites are under `tests/`) |
| Physical corpus (P2.10) | `npm run corpus-gate` | **Not run with a real corpus** — Stage B2 corrected the procedure/gate; Stage B3.1 audit failed on F-01/F-02, so physical collection is not authorised and remains an owner task |

## Detail

### `npm test`
`node tests/run-tests.mjs` — runs every `*-selftest.js` child process.
**Green — 85 suites / 4277 assertions, 0 failed.**

Rev4 exam-production suites (added this tranche):
- `user-membership-selftest.js` (61), `authorization-selftest.js` (54),
  `institution-snapshot-selftest.js` (31), `syllabus-version-selftest.js` (31),
  `question-bank-selftest.js` (39), `question-import-selftest.js` (61),
  `question-review-selftest.js` (14), `exam-generation-selftest.js` (45),
  `question-paper-docx-selftest.js` (26), `bubble-sheet-generation-selftest.js` (33),
  `generated-exam-transaction-selftest.js` (28), `generated-exam-handoff-selftest.js` (10),
  `generation-search-selftest.js` (32), `billing-disabled-selftest.js` (24),
  `generation-end-to-end-selftest.js` (15).
Plus the pre-existing OMR/foundation suites (sheet geometry/renderer, ADM,
robustness, backup, reports, register, scoring, ranking, etc.).

Recent additions: `sheet-catalogue-selftest.js` (61), `adm-reader-scale-selftest.js` (71: 200-DPI radius scaling, all ADM templates, identity, answers, blanks, multi-mark review, failure propagation),
`ui-redesign-selftest.js` (38: route-family active nav, workflow-bar states,
Results-row keyboard access), `exam-form-class-picker-selftest.js` (76: optional
registered-class selection, labels, edit prefill, legacy/custom IDs, assignment
prefill/clear/precedence), `review-export-selftest.js` (70: review audit
payload, summary, audit availability, filename, complete-only export, view
success/failure/blocked paths), `report-export-selftest.js` (53: direct
`buildCSV` RFC 4180/BOM/pending coverage plus `buildCombinedPDF` chart
embedding, pagination, invalid-chart, empty-class and immutability coverage), and
`corpus-gate-selftest.js` (44: synthetic P2.10 manifest/corpus contract tests;
one-image, size, category, coverage, metadata, labelling, adjudication, checksum,
inside-repo and single-copier enforcement; valid synthetic pass). The Stage B3.1
audit confirmed this suite does not run `corpus-gate.mjs`/`scoreImage`; it found
F-01 (truth length/token validation missing) and F-02 (unread questions excluded
from the accuracy denominator). See
`STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`.

### `npm run check`
Imports / exports / dependency resolution: **Green (131 modules)** — 0 unresolved,
0 bare undeclared imports, 0 unused runtime deps.

### `npm run lint`
`eslint src` — **0 errors, 0 warnings.**

### `npm run build`
`vite build && node scripts/build-sw.mjs` — Green. Service worker precaches 64
files (~3045 KB). Pre-existing chunk-size warning (>500 kB) — not new.

### `node scripts/verify-report-charts.mjs`
Vite + Chromium + Canvas2D + pdf.js. **7/7 PASS.** Draws a real comparison
chart, confirms the source bar is visible and the expected blue, embeds it
through `buildCombinedPDF()`, renders page 1 with pdf.js, and samples the chart
region. Checks: visible source pixels, expected RGB, `%PDF-`, embedded image
object, surviving chart pixels, surviving blue/green bars, and a blank no-chart
control. This is the browser fallback for the broken Node `canvas` native
binding; the chart unit assertions live in `report-export-selftest.js` (53).

### `npm run check-licenses`
`license-checker` on the transitive tree — **662 components** within MIT /
Apache-2.0 / BSD / ISC. (`mammoth` was trialled for DOCX then removed because it
pulls `argparse -> PSF-2.0`; DOCX is built on the existing `fflate` dependency.)

### Quick Scan real-file acceptance (2026-12-10)
The D-078 decoder fix was re-verified end-to-end on the original S50 test pack
(15 digital PDFs, `answer_key.xlsx` for TEST ID 001 / SET 01, and
`expected_marks_ground_truth.csv`).

- **Standalone verifier:** `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder "D:\...\zedu_omr_test_pack\pdf" -MaxPages 100` -> **PASS**; all 15 pages decoded as `tpl-ADM-S50-v1`, TEST ID 001, SET 01 with correct rolls (0 ambiguous/review). Report: `QuickScan_Decoder_Verification_Report.txt`.
- **Answer accuracy:** all decoded answers compared with the ground truth: **750/750 match** (50/50 per student).
- **Actual Quick Scan UI (Playwright/Chromium):** imported the answer key through the UI, selected the two original PDFs; `Scan complete: 2 succeeded, 0 failed.` Rows: roll 92361 -> 48/50; roll 68579 -> 47/50 (SET 01 / TEST ID 001, no TEST-ID mismatch).
- **Review/failure paths (UI):** a blank S50 image -> `1 succeeded, 0 failed. 1 sheet(s) need review.` (0/50 row, no failure entry); a non-sheet image -> `0 succeeded, 1 failed.` with `Could not decode sheet: template-unidentified`.
- **Harness note:** external input folders are now allowed through Vite `server.fs.allow` in `scripts/verify-quickscan-decoder.mjs`; before that the dev server returned HTTP 403 for `/@fs` paths outside the workspace. This was a verifier limitation, not a decoder defect.
- **Boundary:** these are digital PDFs. Physical print→photo validation (P2.10) is still an owner task.

### `npm run check-sheet-print`
`node scripts/sheet-preset-audit.js` — **200/200 checks** (EVB + ADM presets).

### `npm test:installability`
`node tests/check-installability.mjs` — 13 passed; offline-reload sub-test skipped
(Playwright network-cut-off limitation).

### `npm run test:unit`
`vitest run` — **1 file / 3 tests PASS** (`tests/unit/core-smoke.test.js`:
canonical roll, exact mark rounding, grade lookup). The main coverage remains in
the self-test suites, not the Vitest matcher.

## Notes
- Historical audit Stage 0 baseline (11/12/26) is recorded in
  `PROJECT_AUDIT_STAGE0.md`; it is read-only and did not add a new gate.
- Rev4 architecture is **local-only restricted** (D-070): no backend, no auth
  security boundary, no AI, billing disabled. See `docs/limitations.md`.
- Rev4 implementation decisions: D-070 (adoption/local-only), D-071 (question +
  generation contracts), D-072 (implementation tranche), D-073 (generation
  defaults/guards).
- Recent decisions: D-074 (Sheets blank-sheet catalogue; EVB retired), D-075
  (answer key `set,QNo,answer,testId`; exam-level negative marking; generation
  deferred), D-076 (presentation-only UI/UX redesign; Results-row keyboard
  accessibility exception), D-077 (Quick Scan compact editor + multi-file /
  multi-page PDF intake via pdfjs-dist, Apache-2.0), D-078 (resolution-independent
  ADM bubble sampling for 200-DPI PDFs + honest decode/review reporting; final
  original-S50 PDF and UI acceptance passed 2026-12-10).
- Physical print→photo validation (P2.10), the real-device spike (P0.8), and the
  baseline/final UI screenshots (360/1440 px, both themes) remain owner tasks.

## Run summary
- `npm install` — dependency tree present and resolvable (lock file committed).
- `npm run dev` — `vite` → http://localhost:5173/ (development).
- `npm run build` — produces `dist/` + service worker.
- `npm run preview` — serve the production build.
