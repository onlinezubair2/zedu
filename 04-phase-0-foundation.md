# 4. Phase 0 - Foundation (Sprints 1-2)

[← Back to index](../README.md)

Phase 0 exists so that every later sprint builds on correct foundations: a repo with build and test gates, a storage layer with a real migration runner, translatable strings before the first view exists, an installable shell, the student register, and the verification tooling. Nothing in this phase is feature work; everything in it removes a documented predecessor fragility by design. Seven foundation items across Sprints 1-2, plus the time-boxed real-device spike P0.8 in Sprint 1 (revision 1, D-019).

## 4.1 P0.1 - Repository Scaffold, Build Pipeline, and Quality Gates

Objective: create the repository skeleton with every quality gate live from the first commit, so no code is ever written outside the gates.

**Table 2: P0.1 specification**

| Concern | Specification |
| --- | --- |
| Scaffold | Vite 5+ project, ES2022 target, sourcemaps, `dist/` output; `index.html` with manifest link; directory layout per Chapter 3.2 |
| npm scripts | `dev`, `build` (vite build + `node scripts/build-sw.mjs` once P0.6 lands), `preview`, `test` (self-test runner), `check` (import graph), `check-sheet-print` (from P2.2 onward), `lint` |
| Import checks | `tests/check-imports.mjs` + `check-missing-imports.mjs`: every module resolves, no missing imports - the predecessor's `npm run check` over 87 modules, rebuilt for this tree |
| ESLint | Flat config from commit 1; lint failure fails the sprint gate |
| Dependencies | Only Appendix B components; `package.json` entries must match actual imports (the dependency-audit discipline, enforced by a `check-deps` script); `check-licenses` audits the full transitive tree against the allowed licence set (D-016) |
| Verification | `npm run build`, `npm run check`, `npm run lint` all green on the scaffold; one trivial self-test suite runs green through `npm test`; one trivial Vitest suite runs under jsdom |

## 4.2 P0.2 - Storage Layer with Migration Runner

Objective: build both IndexedDB databases with a version-stamped migration runner, so no future schema change ever needs backfill code. The predecessor's "no migration layer" fragility is designed out here.

**Table 3: P0.2 specification**

| Concern | Specification |
| --- | --- |
| Databases | `EvalBeeClone` (exams, results, classes, settings, keySets) + `EvalBeeRecords` (teacher, sessions, subjects, templates, classes, students, enrolments) - promise-wrapped helpers, never raw callbacks |
| Migration runner | Per-database `schemaVersion` + ordered migration steps; opening an older store upgrades through each step; migrations are additive only (new stores, new optional fields) |
| Schema v1 | Result records already include `reads[]` (questionId, option, fillRatio, confidence, state), `reviewItems[]`, `status` (complete / pending-review) - the confidence fields are day-one fields |
| Persistence | `navigator.storage.persist()` requested at init; storage quota surfaced in settings |
| Roll uniqueness | Roll number uniqueness per exam enforced at the storage layer |
| Cross-database writes | Reconcile pattern (D-023): EvalBeeClone authoritative; `attachment` pending / done; idempotent link upsert in EvalBeeRecords; reconcile pass on every open; orphan links removed by the same pass |
| Compact reads and images | `reads` persisted as one record per question (D-025); `sheetImages` and `reviewCrops` stores with the retention rules of D-025 |
| Backup freshness | `lastBackupAt` and `resultsSinceBackup` in settings; banner after 7 days or 25 new results (calibrate); optional autosave through the File System Access API where the browser supports it, manual export otherwise (D-023) |
| Verification | Unit tests: CRUD on all stores; simulated v0 store upgraded to v1 via the runner; persist request mocked; JSON export/import of both databases round-trips to identical state; crash-between-steps test for the reconcile pass; compact reads round-trip to the logical per-mark shape |

## 4.3 P0.3 - i18n Scaffolding (Before Any View Exists)

Objective: make every UI string born translatable. The i18n layer is a catalog-based utility, not a framework; the full Hindi catalog and the view-by-view pass land in Phase 5, but the mechanism must precede the first view.

**Table 4: P0.3 specification**

| Concern | Specification |
| --- | --- |
| Module | `src/utils/i18n.js`: `t(key)` with dot-path keys, locale catalogs, `setLocale`, `getLocale`; missing key returns the key itself and logs once (never a blank string, never a crash) |
| Catalogs | `src/i18n/en.js` catalog object; catalog format documented for contributors (flat dot-path map) |
| Discipline | No view may contain a literal user-facing string outside `t()` - enforced by lint rule or review checklist from Sprint 2 |
| Verification | Unit tests: lookup, fallback, locale switch; a smoke test that `en` catalog loads and every `t()` used by the shell resolves |

## 4.4 P0.4 - App Shell, Router, and Settings

Objective: the application shell with routing, theming, and settings - the frame every later view mounts into.

**Table 5: P0.4 specification**

| Concern | Specification |
| --- | --- |
| Router | `src/utils/router.js`: history-based SPA router, route-level dynamic `import()`, `beforeEach` hooks, `View` base class (render/destroy lifecycle) |
| Controller | `src/app.js`: centralised state + `EventEmitter` pub/sub + mutation functions; route registry split by feature module (predecessor's 35-route single-file risk designed out) |
| Shell | Navigation, toasts, modals (`ui-host.js` pattern), CSS custom properties theming, app-level styles |
| Settings | `settings-view.js`: UI language (i18n), grade bands, marking defaults, storage status; persisted in the settings store |
| Verification | Shell render test (jsdom); lazy route loads; settings round-trip; navigation guard test |

## 4.5 P0.5 - Student Register (EvalBeeRecords)

Objective: port the complete student register - the subsystem that anchors roll matching, pre-filled packs, and records integration later.

**Table 6: P0.5 specification**

| Concern | Specification |
| --- | --- |
| Data | `pharmd_courses_by_semester.json` seed: 53 Pharm.D. subjects across 8 semesters; the JSON is the source of truth and is never modified. Copied in from the predecessor repository in S2, with its SHA-256 recorded in Work_Log. Expected structure: an object with a `semesters` array of 8 entries, each with `number`, `label` and a `subjects` array whose entries carry `code` and `name`. The loader checks 8 semesters and 53 subjects and fails with a named error on any mismatch. This structure is stated from the programme description and must be confirmed when the file is copied (D-032, D-034). A catalogue import accepts any file with the same schema, so the v1.0 gate tests the import path, not the Pharm.D. content (D-034) |
| Seeding | `records/seed.js`: idempotent seed with academic sessions (July-June, YYYY-YY cycle labels); re-running changes nothing |
| Tables | teacher (single row), sessions, subjects, templates (frozen EVB sheet definitions), classes, students, enrolments (status-tracked) |
| Views | Records shell + dashboard, classes and class detail, student register and profile, subjects |
| Conventions | Roll key is the 6-digit right-justified canonical form (D-034); an optional `externalId` column maps longer institutional IDs; mutations through `app.js` |
| Verification | Records self-test suite (seed idempotence, CRUD, enrolment status transitions); view render smoke test |

## 4.6 P0.6 - PWA Service Worker and Installability

Objective: the installable, offline-complete shell from Sprint 2 - before any large asset exists, so caching is designed rather than discovered (the predecessor shipped a manifest with no service worker).

**Table 7: P0.6 specification**

| Concern | Specification |
| --- | --- |
| Build | `workbox-build` (MIT) as devDependency only; `scripts/build-sw.mjs` with `generateSW`; `build = vite build && node scripts/build-sw.mjs` |
| Caching | Precache the full application shell (glob: js, css, html, icons, svg, fonts from `dist/`); runtime caching only for opaque requests; `navigationFallback` to the shell; the recognition model and its WASM runtime use CacheFirst once fetched and are never precached (D-024) |
| Registration | `src/main.js`, production only (`import.meta.env.PROD`); service workers require HTTPS or localhost |
| Budget | Precache manifest budget stated now: application shell stays in the low single-digit MB; the Phase 5 ONNX model is never precached - it is runtime-cached behind a non-empty review queue |
| Verification | Installability checks per D-031 (manifest and installability criteria verified in a headless Chromium run with Playwright; service worker active; install path verified); offline reload of every route passes; cache version bump on each release build. Lighthouse is no longer the PWA gate: its PWA category was removed in v12 (checked in revision 1) |

## 4.7 P0.7 - Test and Verification Infrastructure

Objective: the verification tooling as a build asset - self-test harness, unit-test setup, print-check scripts, and the Work_Log discipline - specified before feature code needs it.

**Table 8: P0.7 specification**

| Concern | Specification |
| --- | --- |
| Self-test pattern | `tests/run-tests.mjs` runs every `*-selftest.js` suite and prints per-suite assertion counts; suites assert pipeline invariants (predecessor pattern: 17 suites / 847 assertions, rebuilt as items land) |
| Unit tests | Vitest + jsdom (`vitest-setup.js` helpers); suites live in `tests/unit/` and alongside views |
| Print checks | `check-sheet-print`, `print-check`, `print-setup-2up` script skeletons - activated with the renderer (P2.2) |
| Fixture factory | Design spec for the OMR fixture set and robustness harness (built in P2.3, extended in P3.5): deterministic render + fill synthesis from ground-truth answers, per-mark accuracy and review-route-rate reporting |
| Work_Log | `Work_Log.md` append-only, one entry per session; verification-report format defined |
| Licence audit | `npm run check-licenses` lists every production and development dependency with its licence, transitive ones included; fails on any licence outside MIT, Apache-2.0 and BSD (D-016); runs in every session that changes dependencies and at every release |
| Headless rendering | node canvas (dev-only, Appendix B) supplies Canvas2D to Node for fixture rendering; jsdom remains the DOM test environment, since jsdom has no Canvas2D |
| Verification | Runner executes a trivial suite through `npm test`; per-suite counts print; exit code non-zero on any failure; the fixture-factory design note exists in `docs/` |
## 4.8 P0.8 - Real-Device Recognition Spike (Time-Boxed, Throwaway)

Objective: retire the riskiest bet of the programme before any recognition code is written. The original plan tested phone-camera marker detection and bubble reading only in S7-S11. This spike runs in Sprint 1 on real hardware, and its results freeze the ArUco dictionary (D-019) and settle the library licence question (D-020).

**Table 3a: P0.8 specification**

| Concern | Specification |
| --- | --- |
| Time box | Three working days, in a throwaway folder `spikes/p0-8/` outside the repository. Nothing in it ships. An overrun is recorded as a DECISIONS entry, not absorbed silently |
| Inputs | One printed sheet with four markers in the frozen corner geometry (12 x 12 mm markers in 20 x 20 mm reserves, at least 4 mm quiet zone), generated with the candidate dictionary; one printed block of ten bubbles (five filled, five empty) at layout v1 size; printed on the teacher's printer and, where available, a second printer |
| Dictionary candidates | The dictionary must be one that the generator and js-aruco2 both support identically. The js-aruco2 README lists `ARUCO` (7 x 7 marker including its border, 25 information bits, 1023 codes) and `ARUCO_MIP_36h12` (8 x 8, 36 bits, 250 codes). The earlier wording "4x4 or 5x5, 50-marker class" is withdrawn because js-aruco2 does not list that class. Default expectation: `ARUCO`, generated with js-aruco2's own `Dictionary.generateSVG`, so that generator and detector share one implementation |
| Captures | Two phones (one iOS Safari, one Android Chrome); two lighting conditions (window daylight, indoor tube light); three captures per condition, at a distance that keeps all four markers in frame: 12 captures per phone |
| Measurements | Markers detected and IDs correct per capture; reprojection residual at the four corners, scaled to 300 dpi; effective dpi from marker spacing (D-021); capture path used (ImageCapture or input-capture fallback); whether `createImageBitmap` honours EXIF orientation with `imageOrientation: 'from-image'` in that browser; the ten bubble decisions per capture |
| Exit criteria | (1) At least 11 of 12 captures per phone detect all four markers with correct IDs. (2) Reprojection residual at or below 2 px at 300 dpi on the captures that pass (1). (3) At least 95 percent of bubble decisions correct across all captures. (4) The js-aruco2 LICENSE read from the npm tarball and a file scan of the package recorded, with the disposition per D-020. (5) Dictionary and generator recorded per D-019 |
| If an exit criterion fails | The failure is recorded in DECISIONS.md; the deferred OpenCV.js trigger (`plan/11` §11.5) is evaluated immediately, not after Phase 3; fallback dictionaries and generators are named in D-019 |
| Deliverables | D-019 and D-020 appended to DECISIONS.md; the capture log and numbers kept in the spike notes and carried into Work_Log when P0.7 creates it; anonymised captures moved to the P2.10 corpus folder (no student data) |
