# 3. Architecture Blueprint

[← Back to index](../README.md)

## 3.1 Stack (Fixed for This Programme)

| Layer | Choice | Note |
| --- | --- | --- |
| Language | Vanilla ES modules (ES2022), no framework | Reproduces the predecessor's documented decision: minimal dependencies, no framework tax, offline tool |
| Build | Vite 5+, sourcemaps, `dist/` output | Route-level dynamic `import()` for code splitting from day one |
| Test | Vitest 2+ (jsdom, globals) + self-test suites via a runner script | Both layers: unit tests for helpers/views, self-tests for pipeline invariants (predecessor pattern) |
| Storage | IndexedDB, two databases: `EvalBeeClone` (exam data) + `EvalBeeRecords` (student register) | Independent migration; capacity for OMR images; wrapped in promise helpers |
| Recognition | Pure Canvas2D: greyscale, thresholding, homography, ink sampling; runs in a module worker with OffscreenCanvas where available (D-027) | No CV library in the classical path |
| PDF | `pdfjs-dist` (scan input), `jsPDF` (report output), `pdf-lib` (manipulation) | pdfjs worker served at matching version |
| Excel / ZIP | `exceljs` (XLSX), `jszip` (packaging, xlsx-lite wrapper) | |
| QR / barcode | `qrcode-generator` (output), vendored `jsQR` (decode); `quagga2` (1D, Phase 5) | |
| PWA | `workbox-build` (build-time only, MIT) - service worker generation | Nothing ships to the runtime but generated `sw.js` |
| Dev-only tooling | `playwright` (installability and offline checks, Apache-2.0), `canvas` (node-canvas, headless Canvas2D for fixture rendering, MIT - verify at install), `license-checker` (transitive licence audit, BSD-3-Clause - verify at install) | Never shipped to the runtime (Appendix B) |

Dependencies are frozen in Appendix B with licenses; the license policy in Chapter 11.1 is binding from Sprint 1.

## 3.2 Module Map

Target structure (files appear as their work items land; the layout is fixed now so every spec has an address):

```text
├── index.html                  # App shell, manifest link, ESM entry
├── package.json / vite.config.js / vitest.config.js / vitest-setup.js
├── pharmd_courses_by_semester.json   # Register seed (source of truth, never modified)
├── Work_Log.md                 # Append-only work log (audited every session)
├── public/
│   ├── manifest.json, icons/, guide/, standard-sheets/
├── src/
│   ├── main.js                 # DOMContentLoaded -> openDB -> seed -> initApp; SW registration (prod only)
│   ├── app.js                  # Controller: state, EventEmitter, mutations, route registry
│   ├── app.css, styles/main.css
│   ├── utils/
│   │   ├── router.js           # History SPA router: dynamic import(), beforeEach, View base
│   │   ├── helpers.js          # Formatting, IDs, debounce, grade logic, parseCSV (required/optional schema)
│   │   ├── types.js            # Question types, grade bands, layouts, CSV headers, WRITE_IN_NUMERIC
│   │   ├── i18n.js             # t(key), locale catalogs, missing-key fallback
│   │   └── event-emitter.js
│   ├── services/
│   │   ├── storage.js          # EvalBeeClone DB + migration runner (schema versioning)
│   │   ├── records/             # EvalBeeRecords: schema.js, database.js, seed.js
│   │   ├── omr-reader.js       # Pipeline orchestrator: detect -> register -> read -> route
│   │   ├── aruco-fiducials.js  # Wrapper over vendored js-aruco2 detectMarkers()
│   │   ├── homography.js       # Projective solver, 4+ points, least-squares, collinear guard
│   │   ├── thresholding.js     # binarize(imageData, {method}) + classifyIllumination()
│   │   ├── mark-confidence.js  # Bands, tiers, margin, baseline normalisation, CCIMBGI, routing
│   │   ├── capture-gates.js   # Six capture quality gates
│   │   ├── omr-worker.js       # Module worker: recognition off the UI thread (D-027)
│   │   ├── audit-sample.js     # Seeded audit sampling of auto-accepted marks (D-022)
│   │   ├── reconcile.js        # Cross-database reconcile pass (D-023)
│   │   ├── model-cache.js      # Explicit model download and CacheFirst policy (D-024)
│   │   ├── escape-html.js      # escapeHtml() and JSON-safe embedding for HTML exports (plan/08 §8.3)
│   │   ├── capture-cnn.js      # Review-crop classifier (Phase 5, lazy)
│   │   ├── scoring.js / ranking.js / item-analytics.js
│   │   ├── sheet-geometry.js / sheet-renderer.js / standard-sheets.js / sheet-preset-audit.js
│   │   ├── qr-decode.js / batch-scan.js / sheet-intake.js / sheet-package.js / xlsx-lite.js
│   │   ├── delivery.js / sis-export.js / answer-key-library.js
│   │   ├── report_theme.js / report_charts.js / report_pdf.js
│   │   ├── acceptance.js / demo-data.js
│   │   └── *-selftest.js       # Self-test suites (run by tests/, never in production paths)
│   ├── views/                  # Lazy-loaded view modules (extend View from router.js)
│   └── vendor/                 # Vendored libraries: jsQR.js, js-aruco2/
├── tests/
│   ├── run-tests.mjs           # Self-test suite runner
│   ├── check-imports.mjs / check-missing-imports.mjs
│   ├── check-sheet-print.mjs / print-check.mjs / print-setup-2up.js
│   ├── check-licenses.mjs       # Transitive licence audit (D-016)
│   ├── fixture-factory/        # OMR fixture set generator + robustness harness (P2.3, P3.5)
│   ├── corpus/                  # Real-sheet corpus: images by hash, manifest, labels (P2.10; private, outside the public repository)
│   └── unit/                   # Vitest suites
```

The predecessor's known structural risk - `app.js` accumulating 35+ routes in one file - is designed out: routes are registered by feature modules through a small route registry, and `app.js` keeps only state, events, and mutations.

## 3.3 Data Model and Storage

Two IndexedDB databases, exactly as the predecessor split them (exam data isolated from the student register, enabling independent migration):

**`EvalBeeClone`** - stores: `exams` (subjects, sections, layout, keys, grades, invalid questions), `results` (answers, scores, rank, percentile, grade, identity metadata, and the new confidence fields), `classes`, `settings` (scan, label, header, grade profiles), `keySets` (persistent answer-key library).

**`EvalBeeRecords`** - tables: `teacher` (single row), `sessions` (YYYY-YY academic cycles, July-June), `subjects` (53 Pharm.D. courses), `templates`, `classes`, `students`, `enrolments` (status-tracked).

**Schema version 1 is designed complete** - the greenfield advantage. Result records include, from the first release: `reads` array (per-mark `{ questionId, option, fillRatio, confidence, state }`), `reviewItems` array, and `status` (`complete` / `pending-review`). No backfill migration for the confidence layer ever exists. All future schema changes remain additive with a version-stamped migration runner (the predecessor had none - that fragility is designed out).

Protection: `navigator.storage.persist()` requested at init; export/import JSON backup of both databases (backup format v1) with a round-trip test every time the schema changes.

**Revision 1 additions to schema v1 (additive, before the first release).** Results carry `attachment` (`pending` / `done`, D-023). Review items carry an enumerated `reasons` list (`plan/06` §6.6). Each read carries `auditSample` (D-022). `reads` keeps its logical per-mark shape but is persisted as one compact record per question (D-025). New stores: `sheetImages` (full scans while a sheet is pending review or "keep scans" is on) and `reviewCrops` (crops for review items). Settings gain `lastBackupAt`, `resultsSinceBackup`, `keepScans` and `modelDownloaded`. All of these are additive and covered by the v0-to-v1 migration test and the backup round-trip.


## 3.4 Conventions (Carried Forward, Binding)

1. `textContent` only for user content - never `innerHTML` (XSS).
2. Views extend `View` from `router.js`; all mutations go through `app.js`, never direct IndexedDB writes.
3. Dynamic `import()` at route level; code splitting is a budget rule (Chapter 11.2), not an optimisation.
4. Roll numbers: 6-digit right-justified, everywhere.
5. CSV: comma-only; quoted commas, UTF-8 BOM, CRLF; `parseCSV` takes a `{ required, optional }` header schema (the predecessor's fail-closed flat list is designed out).
6. Pub/sub via `EventEmitter`; self-test files run through the test runner and `acceptance.js`, never in production paths.
7. Score arithmetic uses `roundMarks()` (x 1e6) - never `parseFloat` / `toFixed`.
8. Relative paths from module location; no hardcoded absolute paths.
9. Work on copies; never modify original target artifacts; never skip Work_Log entries; never overwrite context documents without audit.
10. UI strings are born translated: every view uses `t(key)` from Sprint 2 onward (i18n scaffolding precedes all view work).
11. Cross-database writes follow the reconcile pattern: EvalBeeClone is authoritative, the EvalBeeRecords link is idempotent and reconciled on open (D-023).
12. Every value interpolated into an HTML export goes through `escapeHtml()`, and embedded JSON escapes `<` (`plan/08` §8.3).

## 3.5 Build, Scripts, and Quality Gates

npm scripts mirror the predecessor's verification commands so the discipline carries over: `dev`, `build` (vite build + `node scripts/build-sw.mjs`), `preview`, `test` (self-test suites), `check` (import graph over all modules), `check-sheet-print` (corner markers preserved, one page per sheet, no trailing blank). ESLint runs in CI-style pre-commit discipline from Sprint 1. The gates that must stay green every sprint are defined in Chapter 10.3; the fixture set and robustness harness that power the recognition gates are specified in P2.3 and P3.5.
Revision 1 adds `npm run check-licenses` (transitive licence audit, D-016; run whenever dependencies change and at every release) and the installability checks of D-031 under the release gate. Every command is executed by the human in PowerShell and reported back as the AI Feedback Summary (D-030, `plan/10` §10.5).
