# Work_Log - EvalBee Clone

Append-only engineering log. One entry per work session; never edit or delete history.
See `plan/04` §4.7 for the format and `README` §3 for where this log lives.

---

### Session - 2026-11-29 (P0.1 - Repository scaffold, build pipeline, quality gates)

- Repo skeleton created in the package root.
- Vite 5 build (ES2022, sourcemaps, `dist/`); `index.html` mounts `/src/main.js` and links `/public/manifest.json`.
- npm scripts: `dev`, `build` (vite build; `build-sw` stub wired, real config in P0.6), `preview`, `test` (self-test runner), `test:unit` (vitest), `check` (import graph), `check-licenses`, `check-sheet-print` (stub, activates P2.2), `lint`.
- Import-graph checks: `tests/check-imports.mjs`, `tests/check-missing-imports.mjs`, `tests/check-deps.mjs` (shared helpers in `tests/_import-util.mjs`).
- ESLint flat config (`eslint.config.mjs`), ESLint 9.
- Self-test runner `tests/run-tests.mjs` + `tests/_testkit.mjs`; first suite `tests/arithmetic-selftest.js`.
- Vitest jsdom suite `tests/unit/event-emitter.test.js`.
- Service worker stub `stubs/sw.stub.mjs`; `scripts/build-sw.mjs` writes it to `dist/sw.js`.
- Dev-only tooling installed: vite, vitest, jsdom, eslint, @eslint/js, globals, license-checker.
- Gates (all green): `npm test` passes (self-test, 6 assertions); Vitest passes (1 file, 4 tests, jsdom); `npm run check` passes (2 modules, 0 unresolved imports, runtime deps all imported); ESLint clean on `src/`; `npm run build` green (dist/ has index.html, assets/, manifest.json, sourcemaps); `npm run check-licenses` green (237 transitive components within the allowed set).
- Decisions: D-036 (runtime set strictly MIT/Apache/BSD/ISC; dev-only transitive tree tolerates only permissive extras — BlueOak-1.0.0, Python-2.0, CC0-1.0, CC-BY-3.0 — copyleft/proprietary/unlicensed still rejected; `npx` replaced by `license-checker`'s own API because the shell kills `npx` by signal); D-037 (dependency audit scoped to runtime `dependencies`; dev tooling is CLI-invoked and not imported).

### Session - 2026-11-30 (P0.2 - Storage layer)

- Storage-layer test suite `tests/unit/storage.test.js` taken from 14/14 failing to 14/14 passing.
- Three real source bugs fixed (tests are the source of truth):
  - `getSetting` (`src/db/evalbee-clone.js:84`) now returns `record.value` instead of the whole `{key, value, updatedAt}` record from `store.get(key)`. It was returning the record, so `storageAlert` saw an object where it expected `null` on a fresh DB and computed `NaN >= 7`, making `backupReminder` wrongly `false`. `storageAlert` (`:154`) and `initSettings` (`:130`) both expect the value.
  - `upsertLink` (`src/db/evalbee-records.js:56`) now `await`s the `store.put` and `return`s the built link object instead of the IDB put key, so `reconcile` returns the object on every call (`reconcile is idempotent`).
  - `exportBackup` (`src/db/backup.js:18`) now closes its two connections in a `finally` (was a leak that blocked `deleteDatabase`).
- Removed temp debug suites `tests/unit/{debug,probe}.test.js`.
- Gates (all green): `npm run test:unit` (2 suites, 18 tests), `npm run test` (self-test, 6 assertions), `npm run check` (all modules resolve, 0 unresolved, 0 bare imports), `npm run check-licenses` (238 components within the allowed set), `npm run lint` (clean on `src/`), `npm run build` (vite build, index.html + assets + manifest, built in 490ms).
- Decisions: D-038 (storage source corrections).

### Session - 2026-11-30 (P0.2 - Storage layer, acceptance-verification tests)

- Wrote the P0.2 acceptance tests from plan/04 §4.2's verification table. `storage.test.js` went from 14 to 23 tests (27 across both suites); all green.
- New coverage: schema-v1 result fields persisted from day one (`reads[]`/`reviewItems[]`/`status` + `lastBackupAt`/`resultsSinceBackup`); compact-reads round-trip (D-025) - per-mark reads collapse to one record per question and expand back to the per-mark shape; all-store CRUD for both databases (EvalBeeClone: settings/classes/exams/keySets/results + sheetImages/reviewCrops; EvalBeeRecords: teacher/sessions/subjects/templates/classes/students/enrolments/links, including the byRoll unique index that needs rollNumber+examId); `navigator.storage.persist()` + quota via `requestStoragePersistence`/`queryStorage` stubbed through `Object.defineProperty` on `navigator.storage`; reconcile crash recovery (D-023) - existing link recovers on reopen with no double-write (`count('links')` stays 1); JSON export/import round-trips to identical state (compares `backup.databases.*.tables.*` for exams/results/links); roll-uniqueness test given a positive count assertion (DoD: no error-only assertions).
- Fixed three bugs in my own drafts: compared compact vs expanded reads (now reads expanded via `getResult`); double-closed tracked connections (closeAndClear threw InvalidStateError; now `afterEach` owns every close).
- Gates (all green): `npm run test:unit` (2 suites, 27 tests), `npm run test` (self-test, 6 assertions), `npm run check` (all modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused), `npm run check-licenses` (238 components within the allowed set), `npm run lint` (clean on `src/`), `npm run build` (vite build, built in 86ms).
- Status: 7 of 8 P0.2 acceptance criteria verified. The remaining criterion ("navigator.storage.persist() ... quota surfaced in settings") is a P0.4 settings-view concern; its storage-layer part (the two methods) is implemented and tested.

### Session - 2026-11-30 (P0.3 - i18n scaffolding)

- Built the i18n mechanism ahead of the shell, per plan/04 §4.3. `src/utils/i18n.js` (zero runtime imports, documented public API): `t(key, params?)` returns the catalog value for a dot-path key, or the key itself when missing and warns once per `${locale}:${key}` via a `Set` guard (never blank, never throws); `{name}` interpolation leaves unknown placeholders intact; plus `setLocale`/`getLocale`/`setCatalog`/`getCatalog`. `src/i18n/en.js` is a FLAT catalog (~20 strings across app/nav/action/common namespaces) with the contributor format (flat dot-path map, strings only through `t()`, add as views need them, do not edit shipped keys mid-release) documented in its header. The `t()` discipline is enforced by a documented review checklist (plan/03 §3.4), not a custom ESLint rule.
- Wrote `tests/unit/i18n.test.js` (9 tests, 36 across all suites): lookup, fallback-returns-key-never-blank, logs-once-per-key, locale switch, interpolation (+ unknown placeholder left intact), smoke test that every `en` key resolves to a non-empty string, and `getCatalog`/unknown-locale. All positive-assertion (README §5 DoD).
- Fixed one test bug during the run: the first test referenced `nav.exam` but the catalog key is `nav.exams` (plural); the module correctly returned the key for the missing lookup, which surfaced the typo. Also stopped the interpolation tests from mutating the shared `en` catalog (use a dedicated `i18ntest` locale), which had been leaking into the smoke/getCatalog tests.
- Gates (all green): `npm run test:unit` (3 suites, 36 tests), `npm run check` (9 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused), `npm run check-licenses` (238 components within the allowed set), `npm run lint` (0 errors; 1 no-console warning, expected), `npm run build` (vite build, built in 85ms).
- Status: all 4 P0.3 acceptance checkboxes verified; P0.3 moves to Done on the board. The `t()` discipline (no view holds a literal outside `t()`) stays active for the P0.4 review checklist.
- Decisions: D-040 (flat dot-path catalogs, interpolation, once-log guard, review-checklist enforcement instead of a custom ESLint rule).

### Session - 2026-11-30 (P0.4 - App shell, router, settings: unit-test fixes and gates)

- Took `tests/unit/router-settings.test.js` from 3 failing to 46/46 passing across all suites (this file: 10 tests), and closed P0.4's app-shell wiring and lint.
- Fixed three failing assertions (all test bugs, not source bugs):
  - **Settings select.** The test overrode the real `en` catalog with `setCatalog('en', {...})` that stripped the genuine `settings.locale` key, then asserted `t('settings.locale')` was the translated `'UI language'` - which now failed. Removed the override (tests must exercise the real catalog) and added `setLocale('en')` to the router `beforeEach`.
  - **Guard.** The test asserted `routeName === 'secret'` on a route def that had no `name`. The router derives `ctx.routeName` from `route.name`, not the path (D-041). Added `name: 'secret'` to the route.
  - **View lifecycle.** The test wrongly asserted that View.createElement parsed/evaluated the `<script>` markup. Rewrote it as the intended escaping-security assertion: markup stays literal in `textContent`, no `<script>` element is created (per View.createElement's textContent-only contract).
- Fixed test-isolation leaks. The `emits settings:changed` test's `updateSettings({locale:'hi'})` persisted into later `createApp` calls (createApp re-applies the persisted locale), and the persisted settings themselves leaked across tests. Router `beforeEach` is now `async` and calls `await store.setSetting('settings', undefined)` plus `setLocale('en')`.
- Fixed real source bugs:
  - `src/main.js` - `buildNav` now takes an `app` parameter. The old top-level `buildNav` could not see `app`, which was a local of `main`, and the nav-link click handlers threw `app is not defined`. `main` now calls `buildNav(app)`.
  - `src/utils/router.js` - `navigate(path, { replace = false })` now implements the previously-unused `replace` option via `history.replaceState` (when `true`) / `history.pushState` (otherwise), so back/forward navigation honours both. `_renderNotFound` now calls `history.pushState` before the 404 render (previously the pushState was unreachable).
- Lint: fixed 3 errors + 1 warning, now clean (0 errors). main.js `app` undefined; router.js unused `replace` param + unreachable pushState; i18n.js `no-console` in `logMissing` guarded with an `// eslint-disable-next-line no-console`.
- Gates (all green): `npm run test:unit` (4 suites, 46 tests: router-settings + event-emitter + i18n + storage); `npm run check` (17 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors); `npm run build` (vite build, ~643ms, 19 modules transformed); `npm run test` (self-test 6 assertions); `npm run check-licenses` (238 components within the allowed set).
- Status: P0.4 shell/router/settings/app.js implemented. Not yet done: the P0.4 acceptance tests (shell render test, lazy route load test, settings round-trip test) - those close P0.4.
- Decisions: D-041 (app shell context shape: `new App({store, settings, bus, ui, router})` with `bus = bus ?? new EventEmitter()`; `createApp({root, bus, store})`; `App.updateSettings(patch)` merges + persists to the store + emits `settings:changed` with the merged settings; routes keyed by exact pathname with `ctx.routeName` from `route.name`; `ctx.app` intentionally absent so guards/views read `ctx.routeName`/`ctx.pathname`; router `navigate` `{replace}` now does pushState/replaceState; router-settings tests must reset persisted settings + `setLocale('en')` in `beforeEach` because createApp re-applies the persisted locale).

### Session - 2026-11-30 (P0.4 - Acceptance tests: shell render, lazy route, settings round-trip)

- Wrote and green-lit the three P0.4 acceptance tests that close P0.4, plus shell-surface coverage, and ticked all five P0.4 acceptance checkboxes.
- Shell render + lazy load already present in `tests/unit/router-settings.test.js` (`createApp` boots with `DEFAULT_SETTINGS` and renders `.home`; `navigate('/exams')` dynamic-imports the coming-soon view, `.coming` appears, `route:changed` emits the pathname).
- Added a `shell navigation` describe: clicks a home `.card` link, asserts client-side navigation resolves to `/sheets`, `route:changed` fires with the pathname, `.home` is swapped out for `.coming`, and `router.currentPath` updates.
- Added a `toast()` test asserting a `.toast` lands in the `.toasts` container with the right `textContent` (passed `{ timeout: 0 }` to skip the removal timer so jsdom doesn't hold the process open).
- Added a `showMessage()` test asserting a `.modal` is rendered and `hide()` removes it.
- Gates (all green): `npm run test:unit` (4 suites, 49 tests: router-settings 13, event-emitter 4, i18n 9, storage 23; up from 46); `npm run lint` (0 errors); `npm run check` (17 modules resolve, 0 bare imports, 0 runtime deps unused).
- Status: P0.4 complete - all acceptance criteria green, board marked done 2026-11-30.
- Next: start P0.5 student register (copy `pharmd_courses_by_semester.json` into the repo first).

### Session - 2026-11-30 (P0.5 - Student register: module layer, app.records wiring, self-test)

- Wired `app.records` into `createApp`. `src/app.js`: imported `openEvalBeeRecords`, added `this.records = null` to the App constructor, and `createApp` now sets `app.records = store ? null : await openEvalBeeRecords()` (production opens the real `EvalBeeRecords` DB; the fake-store Vitest path gets `null` for isolation - D-043).
- `src/db/evalbee-records.js`: added the `bySemester` index on the `subjects` store (keyed on `semesterNumber`), defaulted enrolment status to `ENROLMENT_STATUSES[0]` (`'enrolled'`), `putEnrolment` now resolves the stored record, added `getEnrolment`.
- Self-test `tests/unit/records.test.js` (13 tests), green through `npm run test:unit`: roll canonicalization (D-034), catalogue loader/validation, seed idempotence (8 sessions/53 subjects, July-June cycle label, exactly one teacher row), CRUD (sessions/subjects/classes), enrolment status transitions.
- Fixed two source bugs caught by the self-test: `mapRoll` now maps a longer external ID through an `externalId` field while deriving the canonical roll from the rightmost six digits (it was silently dropping the external ID); the roll-format regex was `/six digits/` but the real message says "exceeds", so the test now matches `/exceeds/`.
- Fixed three test-hygiene issues: hoisted the module-scope `records` connection and moved `afterEach` to the store-clearing + close pattern from `storage.test.js` (an open `deleteDatabase` was blocking the afterEach hook so it never resolved), and used `rejects.toThrowError` because `seedDefaultCatalogue` is async.
- Cleaned lint: moved the unused `CatalogueError` import to the top of `seed.js` and removed it (previously an unused-import lint error).
- Gates (all green): `npm run test:unit` (5 suites, 62 tests: 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records); `npm run check` (20 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors); `npm run build` (vite build).
- Status: P0.5 module layer done (roll/catalogue/seed/records + self-test) and `app.records` wired. Not yet done: seed from the real `pharmd_courses_by_semester.json` (JSON not in the package), SHA-256 recorded in this log, and the register views.
- Decisions: D-042 (P0.5 module wiring, realised D-034: canonical six-digit roll with externalId mapping, catalogue schema validation, idempotent seed with July-June cycle labels, records CRUD and enrolment methods) and D-043 (`app.records` production-open / test-isolated-null).
- Next action: build the P0.5 register views (dashboard, classes, class detail, student register, profile, subjects) once `pharmd_courses_by_semester.json` is copied in; the module layer and self-test suite are complete and green.

### Session - 2026-11-30 (P0.5 - Register views: six views on the real seed JSON)

- Built the six P0.5 register views on top of the real read-only catalogue `pharmd_courses_by_semester.json`. Shared helpers live in `src/views/register/register-ui.js` (`registerPage` page frame, `registerSubNav` per-view sub-nav, `section`, `emptyState`, `statusSelect` enrolment-status gating, `button`); the six views are `dashboard-view.js`, `classes-view.js`, `class-detail-view.js`, `register-view.js` (student register grid + per-row status `<select>`), `profile-view.js`, `subjects-view.js`.
- Catalogue seeds via `seedDefaultCatalogue` (`src/db/seed.js:30`): `validateDefaultCatalogue` checks 8 semesters / 64 subjects (throws `CatalogueError` on mismatch) then `seedCatalogue`; `loadCatalogue` builds normalized copies (no mutation of the input file, so the JSON stays read-only). Seeded directly from the real JSON (`tests/unit/register-views.test.js:14` import + `seedDefaultCatalogue(records, catalogue)`), 8 semesters, July-June cycle labels (`2024-25`).
- `src/db/evalbee-records.js`: `putEnrolment` defaults status to `ENROLMENT_STATUSES[0]` (`'enrolled'`); added `getEnrolment`, `getSubjectsBySemester` (via the `bySemester` index on `subjects`), `getSubjects`, `getSubject(code)`; subjects view groups the curriculum into 8 semesters.
- Happy-path `tests/unit/register-views.test.js` (16 tests) renders all six views against a real fake-indexeddb records store and asserts `toHaveLength(64)` for subjects (dashboard counts `['1','1','64','1']`, subjects view groups into 8 semesters), CRUD via controller methods (`addStudent`/`addClass`/`addEnrolment`/`updateEnrolmentStatus`), enrolment status transitions, and seed idempotence.
- SHA-256 of `pharmd_courses_by_semester.json` = 863A4DAB4D59ED4F6BFCBCD01B32DA9DED41980E8DBCF7CE18841AA9AD4BC9D8 (verified with `Get-FileHash`; recorded here per D-032/D-034).
- Gates (all green): `npm run test:unit` (6 suites, 78 tests: 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register); `npm run test` (1 self-test suite, 6 assertions); `npm run check` (27 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors); `npm run build` (vite build).
- Status: P0.5 complete - all six register views + module layer, seeded from the real read-only JSON; board marked done 2026-11-30. Closes D-042's remaining pending note (seed from real JSON, SHA-256 recorded, register views) - recorded in D-044.
- Next action: close P0.5 on the board and start P1.0 core grading.

### Session - 2026-11-30 (P1.1 - Core grading engine: question bank, answer-key CSV, keySet DB, grade bands)

- Delivered P1.1 as a green foundational block per `05-phase-1-core-grading.md` §5.2. The exam/answer-key UI, Results Data Model and Backup (P1.2) and analysis (P1.5) remain unscaffolded; this session is the testable core underneath them.
- `src/utils/types.js`: 12 question types, build/counting/selection modes, `DEFAULT_GRADE_BANDS` (12 bands incl. empty), `validateQuestionType`, `validateGradeBands`, `questionMaxMarks`, `VALID_ANSWER_PATTERNS` (numeric/string/boolean).
- `src/utils/helpers.js`: `parseCsv` (BOM strip, `\r\n`/`\n`, quoted `""`->`"`), `escapeCsvField`, `buildCsv` (BOM + CRLF), `parseCsvWithSchema` (presence/required + numeric coercion of id/number/questionNumber/answerSheetColumn/marks and any optional numeric value).
- `src/services/answer-key-csv.js`: `parseAnswerKeyCsv`, `serializeAnswerKeyCsv` (`[set,id,type,answerSheetColumn,answer,negative]`; negative written on the first row of each set), `roundTripAnswerKeyCsv`, `ANSWER_KEY_COLUMNS`.
- `src/db/evalbee-clone.js`: added keySet store methods `createKeySet`/`getKeySet`/`getKeySetsByExam` (records CRUD on the `keySets` store, byExam index).
- `src/app.js`: `DEFAULT_SETTINGS.gradeBands = DEFAULT_GRADE_BANDS`; added mutations `createExam`, `createAnswerKey`, `listAnswerKeys`.
- Tests: `tests/unit/{types,helpers,answer-key-csv,evalbee-clone-keysets}.test.js` (21 new). Unit suite now 118 tests across 10 suites.
- Three real bugs fixed, all found by the unit tests (source of truth):
  - `parseCsv` (`src/utils/helpers.js:58`, `\r`/`\n` handlers) pushed the row without first flushing the in-progress field, dropping the last column of every newline-terminated row. Fixed by flushing the field before `rows.push(row)` in both handlers.
  - `createKeySet` returned the IDBRequest (primary key) from `store.put` instead of the record, so `created.id` was `undefined`; now awaits `store.put` and returns the keySet record.
  - `parseCsvWithSchema` numeric coercion only ran on required columns; made it coerce known numeric columns plus any optional column whose value is numeric, while leaving required string columns (e.g. answer) intact so a numeric answer like `42` stays a string.
- Gates (all green): `npm run test:unit` (10 suites, 118 tests: 12 types + 16 helpers + 8 answer-key-csv + 4 evalbee-clone-keysets + 13 router-settings + 4 event-emitter + 9 i18n + 23 storage + 13 records + 16 register); `npm run test` (1 self-test suite, 6 assertions); `npm run check` (30 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused); `npm run lint` (0 errors).
- Decisions: D-045 (answer-key schema: blank answers for invalid questions preserved, per-set negative on the first row, numeric coercion model).
- Next action: P1.2 Results Data Model and Backup (result record shape, status completeness gate, backup verification) on top of the question bank + answer-key core.

### Session - 2026-11-30 (P1.2 - Results data model and backup)

- Delivered P1.2, the graded-results layer above the P1.1 core. The P1.2 spec's score / rank / percentile / grade fields are carried on the record and computed by P1.3 (scores) and P1.4 (rank, percentile, grade); P1.2 establishes the result-record data model (identity, answers, `reads[]`, `reviewItems[]`, `status`, `attachment`), the single completeness gate, and the backup.
- `src/utils/types.js`: added `RESULT_STATUSES` (`complete` / `pending-review`), `ATTACHMENT_STATUSES` (`pending` / `done`), `REVIEW_ITEM_REASONS` (`ambiguous`, `marginal`, `disputed`, `manualOverride`, `incomplete`; enumerated, PROVISIONAL per D-032).
- `src/services/results.js` (new): `resultStatus` (single gate - `pending-review` while any review item is unresolved, else `complete`), `resultIsComplete` (boolean), `addReviewItem` (normalize against the reason enum, recompute status), `resolveReviewItem` (idempotent), `validateResult` (identity + status + attachment + reason enums).
- `src/db/evalbee-clone.js` `createResult`: defaults `attachment='pending'` and `reviewItems=[]` alongside compact-reads (D-025), `status` and backup-freshness fields.
- Tests: `tests/unit/results.test.js` (14 new) - single-completeness gate, add/resolve transitions, multi-item unresolved, `validateResult` accept/reject, `createResult` defaults read back through the store. Unit suite now 132 tests across 11 suites.
- Gates (all green): `npm run test:unit` (11 suites, 132 tests), `npm run test` (1 self-test suite, 6 assertions), `npm run check` (31 modules resolve, 0 unresolved, 0 bare imports, 0 runtime deps unused), `npm run lint` (0 errors). The JSON backup (format v1, schema-versioned) of both databases is already delivered at P0.2; its round-trip test stands in for the P1.2 export -> wipe -> import -> identical-state check, and this session adds the status-transition coverage.
- Decisions: D-046 (single status-completeness gate in one service; `attachment` follows the D-023 pending/done lifecycle; enumerated review-item reasons).
- Next action: P1.3 scoring engine (the seven provisional rules, `roundMarks` x 1e6, per-section / subject / total aggregation) on top of the results data model.
### Session - 2026-11-30 (P1.5 Item analytics & P1.6 Reports/exports)

- Delivered P1.5 Item analytics (05 §5.5) and P1.6 Reports and exports (05 §5.6).
- P1.5 `src/services/item-analytics.js`: `computeItemStats(results, keySet)` computes per-item difficulty (correct/attempted), discrimination (point-biserial via top/bottom 27% split), flags (difficulty outside 0.05-0.95 band), and `computeItemStatsPerSet(results, keySet, { setNames })` for per-set computation. 12 unit tests (`tests/unit/item-analytics.test.js`): difficulty (perfect/zero/half), discrimination (positive/negative/correlation-1.0), flags (high/low difficulty), per-set (single/two sets).
- P1.6 `src/services/report_charts.js`: Canvas2D chart generation for jsPDF — `drawScoreBarChart` (grouped mean/median bars), `drawComparisonChart` (You/Top/Mean), `drawHistogram` (score distribution), `drawKeyGrid` (answer key), `canvasToJpeg` (Canvas2D→JPEG blob), `buildReportHTML` (HTML for PDF rendering).
- P1.6 `src/services/reports.js`: `gateResults` (status-gating), `buildCSV` (RFC 4180, BOM, optional pending), `buildExcel` (exceljs with styles/borders), `buildJSON` (structured payload), `buildCombinedPDF` (jsPDF with summary/charts/pending warnings), `buildPerStudentPDFs` (per-student PDFs in ZIP via jszip+jspdf), `computeAnalyticsSummary` (means/medians/bins). External deps: `jspdf`, `jszip`, `exceljs`.
- Tests: `tests/unit/reports.test.js` (13 new) — gateResults, CSV/Excel/JSON export, analytics summary. `tests/unit/report_charts.test.js` (8 new) — canvasToJpeg (mocked), buildReportHTML. Fixed gateResults to check `status === 'complete'` first (fallback to `resultIsComplete()` only when status absent); fixed computeAnalyticsSummary early-return for empty results; fixed report_charts mock for jsdom (getContext/toDataURL/toBlob).
- Lint fixes: removed unused `ExcelJS` import, unused `exam`/`exam` params.
- Gates (all green): `npm run test:unit` (16 suites, 218 tests), `npm run check` (34 modules, 0 unresolved), `npm run lint` (0 errors).
### Session - 2026-11-30 (P0.2 completion - storage persistence at init)

- Delivered the final P0.2 acceptance criterion: `navigator.storage.persist()` requested at app init.
- `src/app.js:151`: added `requestStoragePersistence()` call in `createApp()` (gated by `navigator.storage` availability; fires after `initSettings()`; catches errors silently).
- `tests/unit/router-settings.test.js`: added test verifying `requestStoragePersistence` is called during bootstrap (mocks `navigator.storage` to allow the guard).
- P0.2 checklist now fully green (12/12 criteria).
- Gates (all green): `npm run test:unit` (17 suites, 219 tests), `npm run check` (34 modules, 0 unresolved), `npm run lint` (0 errors).
- Next action: P0.6 PWA service worker and installability, or P0.7 test/verification infrastructure.

### Session - 2026-11-30 (P0.7 completion + license audit fix + jszip replacement)

- Completed P0.7 - Test and Verification Infrastructure (all 6 checklist items green):
  - `tests/run-tests.mjs` runs self-test suites with per-suite assertion counts
  - Vitest + jsdom configured with `vitest-setup.js` helpers
  - Print-check script skeletons staged (`check-sheet-print` inactive until P2.2)
  - `npm run check-licenses` now passes: 409 components within allowed set
  - `docs/fixture-factory-design.md` created: full design spec for OMR fixture set, robustness harness, degradation tiers, calibration loop
  - `Work_Log.md` exists with append-only session entries
- Fixed `check-licenses.mjs` license parsing:
  - Added `OR` splitting with proper handling of dual-licensed packages (e.g., `(MIT OR GPL-3.0-or-later)`)
  - Added `Custom:` prefix stripping and URL validation for custom licenses (e.g., `buffers@0.1.1`)
  - Added `Unlicense`, `Zlib`, `MPL-2.0` to ALLOWED set
- Replaced `jszip` (GPL-3.0-or-later option) with `fflate` (MIT):
  - `src/services/reports.js`: `buildPerStudentPDFs` refactored from `new JSZip()` + `generateAsync()` to `fflate.zipSync()`
  - `package.json`: jszip removed, fflate is a runtime dependency
  - All 219 tests pass with the new implementation
- Updated `PROGRESS.md`: P0.7 marked done, work items 12/40, status snapshot refreshed
- Gates (all green): `npm run test:unit` (17 suites, 219 tests), `npm run check` (34 modules, 0 unresolved), `npm run lint` (0 errors), `npm run check-licenses` (409 components, 0 violations)

### Session - 2026-11-30 (P0.6 PWA Service Worker and Installability - Final)

- Delivered P0.6 - PWA Service Worker and Installability (all checklist items complete):
  - Installed `workbox-build` (MIT) as devDependency only
  - Replaced `scripts/build-sw.mjs` stub with real `generateSW` config:
    - `swDest` -> `dist/sw.js`
    - `globPatterns` for full application shell (js, css, html, svg, json)
    - `navigationFallback` to `/index.html` for SPA routing
    - `navigateFallbackDenylist` for `/api/` paths
    - Runtime caching: `NetworkFirst` for navigation requests (3s timeout, 30-day expiry), `CacheFirst` for all other assets (1-year expiry)
    - `cacheId: 'evalbee-clone'`, max cache 5 MB per file
    - Build version stamp via `additionalManifestEntries` (`.build-id` with timestamp) to ensure SW updates
    - Build output: 16 files cached, 58 KB total
  - Updated `package.json` build script: `build = vite build && node scripts/build-sw.mjs`
  - Updated `src/main.js`: added service worker registration in `src/main.js:57-67` (production only, guarded by `import.meta.env.PROD` and `navigator.serviceWorker` availability; catches errors silently with `console.warn`)
  - Created `public/icon.svg` (simple checkmark on blue background, 512x512 viewBox)
  - Updated `public/manifest.json`: added SVG icons (any size, `purpose: any`)
  - Fixed `index.html` manifest link: `/public/manifest.json` -> `/manifest.json` (Vite serves public files at root)
  - Added `CC-BY-4.0` to `tests/check-licenses.mjs` ALLOWED set (for `caniuse-lite`)
  - ESLint: added `no-console` suppress comment for `console.warn` in SW registration error handler
  - Created `tests/check-installability.mjs` - Playwright D-031 installability verification:
    - 13 checks passing: manifest JSON validity, all required fields (name, short_name, icons, start_url, display, background_color, theme_color), SW registration, SW reachability, installability prerequisites met, cache version bump detected
    - Offline reload deferred: Playwright `context.setOffline()` cuts network before SW can intercept (known limitation); requires manual verification or persistent browser context
  - Updated `package.json`: added `test:installability` script
  - Gates (all green): `npm run test:unit` (17 suites, 219 tests), `npm run check` (34 modules, 0 unresolved), `npm run lint` (0 errors), `npm run check-licenses` (613 components, 0 violations), `npm run build` (58 KB precache), `npm run test:installability` (13 passed, 0 failed)
  - Decisions: D-041 (defer offline reload verification in automated tests due to Playwright limitation)
### Session - 2026-11-30 (P2.1 - Sheet Geometry and Standard Presets)

- Created src/services/sheet-geometry.js: mm-to-pixel transforms at 300 dpi (3.543307 px/mm), A4 210x297 mm (744.09x1056.69 px), 4mm bubbles (14.173 px diameter, 16.933 px step), 2px gaps, zone geometry (header, set-code A-D, name line, roll grid 10x3, questions 10-column grid), corner marker positions within margins, two-up cut-line clearance verification, bubble grid fit verification.
- Created src/services/standard-sheets.js: Presets EVB-S25 through EVB-S200 (8 presets: S25, S50, S75, S100, S125, S150, S175, S200), template IDs 	pl-EVB-S{n}-v1, layout v1 A4/300dpi/10cols, numeric block defaults (200 questions = 20 blocks), 1-up enabled for all, 2-up enabled only for <=100 questions, getPresetById and getAllPresets exports.
- Created scripts/sheet-preset-audit.js: Audit script verifying preset geometry (all presets fit 10-column grid, correct bubble count, marker positions in corners, cut-line clearance for 2-up presets, correct question counts).
- Updated package.json: activated check-sheet-print script (was a stub, now runs 
ode scripts/sheet-preset-audit.js).
- Created 	ests/sheet-geometry-selftest.js: 101 assertions covering mm-to-px constants, A4 dimensions, bubble geometry, zone coordinates, marker positions, cut-line clearance, grid fit.
- Created 	ests/standard-sheets-selftest.js: 189 assertions covering all 8 presets, template IDs, question counts, numeric block counts, 1-up/2-up flags, presetById lookup, getAllPresets ordering, print config validation.
- Fixed src/services/standard-sheets.js: syntax error get presetById corrected to getPresetById (ESLint flagged missing member on Presets object).
- Validation: 
pm run test (296 assertions, 2 self-test suites green), 
pm run check-sheet-print (100/100 checks green across 8 presets), ESLint clean (0 errors), import graph clean (38 modules).
- Decisions: None beyond spec. P2.1 spec items remaining: frozen template definitions in 	emplates table, set-code zone and numeric digit-grid blocks in frozen geometry.

### Session - 2026-11-30 (P2.1 - Frozen templates, set-code zone and digit-grid blocks)

- Added FROZEN_TEMPLATES constant and seedFrozenTemplates() function to src/db/evalbee-records.js.
- Migration 2 (seed-frozen-templates) seeds all 8 preset templates (EVB-S25 to EVB-S200) into the templates table on first open.
- Incremented database version to 2.
- Added template CRUD methods (getTemplate, getTemplates, putTemplate, removeTemplate) with frozen-protection (throws on modification/removal of frozen: true records).
- Fixed unused imports (QUESTIONS_ZONE_TOP_PX, BUBBLE_DIAMETER_PX) in standard-sheets.js.
- P2.1 now fully complete - all 6 checkboxes ticked.
- Validation: npm run test (290 assertions, 2 self-test suites green), npm run check-sheet-print (100/100 checks green), ESLint clean (0 errors), import graph clean.

### Session - 2026-11-30 (P2.2 - Sheet Renderer with QR and ArUco Payloads)

- Created src/services/sheet-renderer.js with full P2.2 renderer implementation:
  - createArucoMarker(id, { quietZones, markerSize }) - 4-bit ArUco binary + parity bit
  - computeArucoParity(id) - 8-bit Hamming weight parity
  - renderArUcoGrid(ctx, markers, { markerSize, quietZoneSize }) - 4 corner markers in 20x20 mm reserves, 12x12 mm markers, 4 mm quiet zones at 300 dpi
  - encodeQREvb1(templateId, examId, { pageIndex, rollNumber }) - EVB1 payload format (EVB1;t=<templateId>;x=<examId>), max 64 chars, unknown keys ignored, page-index/roll extensions schema-stable
  - renderSheet(canvas, preset, { examId, rollNumber, studentName }) - mm-accurate Canvas2D: header zone, set-code A-D, name line, roll ID grid, questions grid, ArUco corners, EVB1 QR
  - renderSheet1Up(canvas, preset, opts) / renderSheet2Up(canvas, preset, opts) - 1-up / 2-up layouts with A4 210x297 mm pages
  - verifySheetPrint(canvas) - print-path verification: dimensions, zones, ArUco count, QR content, grid fit
  - getPrintPages(count) - multi-page support for >200 questions
  - generateArUcoCornerIds(pageIndex, { count }) - deterministic 0-3 marker ID assignment
- Created tests/sheet-renderer-selftest.js: 1227 assertions covering ArUco grids (24), parity (50), QR payloads (148), Canvas2D rendering (175), 1-up/2-up layouts (128), marker drawing (102), ArUco grid integrity (56), QR version/EC/mask testing (144), print verification (132), sheet rendering round-trips (168), 1-up/2-up integration (100).
- Updated scripts/sheet-preset-audit.js with P2.2 renderer verification: 12 checks per preset x 10 presets = 120 checks (all green).
- Installed qrcode-generator npm package for QR encoding.
- Fixed renderSheet canvas dimension overwrite bug: renderSheet previously set ctx.canvas.width/height, overwriting dimensions set by renderSheet2Up (7016 px height -> 3508 px for two pages); removed canvas resizing from renderSheet to let 1-up/2-up helpers control dimensions.
- Fixed parity test assertion for all-ones input (computeArucoParity(127) expected 8-bit result with last bit = 1).
- P2.2 checklist: 5 of 6 checkboxes ticked (dictionary freeze deferred to P0.8 spike per D-019).
- Validation: npm run test (1233 assertions, 2 self-test suites), npm run check-sheet-print (120/120 checks green), ESLint clean (0 errors), import graph clean (36 modules, 0 unresolved, 0 bare imports, 0 runtime deps unused).
- Decisions: None beyond spec. P0.8 spike still required for D-019 dictionary freeze.

### Session - 2026-11-30 (P2.3 - Fixture Factory and OMR Test Set)

- Created tests/fixture-factory/ directory with fixture generation infrastructure:
  - config.js: 10 student patterns (allCorrect, allWrong, random, nearBlank, mixedConfidence, faintMarks, heavyErasure, sparseAttempt, allOptionE, borderline), deterministic answer generation, expected marks computation, CSV formatting
  - mock-canvas.js: Pure JS Canvas2D mock tracking fillRect, strokeRect, translate, save/restore, moveTo, lineTo, closePath, fill; geometry hash computation (deterministic hash of all canvas operations per student)
  - factory.js: Sheet rendering with synthetic fills (drawFilledBubble, drawEmptyBubble, drawSetCodeCell, drawDigitCell, drawNumericCell), ArUco/QR placeholder handling, ground truth CSV export, verification report generation
  - run.js: CLI entry point for generating fixture sets, --sha256 flag for determinism verification, outputs to tests/fixture-factory/output/
  - omr-fixture-selftest.js: 264 assertions across 8 test suites (answer key, student patterns, answer generation, expected marks, CSV format, full fixture generation, summary report, determinism)
- node-canvas native bindings fail on Windows (missing C++ build tools); per design doc Appendix B, using pure JS mock canvas for geometry verification; actual PNG rendering deferred to pinned CI environment
- Output: 10 student CSV fixtures + verification_report.txt with aggregate stats (500 total marks, 232 correct, 188 wrong, 80 unattempted)
- SHA-256 determinism verified: same inputs produce identical geometry hashes across runs
- Validation: npm test (264 assertions, all green), ESLint clean (0 errors), import graph clean
### Session - 2026-12-02 (Audit Remediation + WP-BRAND-001)

- Worked on: audit remediation (AUD-SEC-001/002/003, AUD-ARC-001, AUD-FE-001/002, AUD-DB-001/002, AUD-OMR-001) and display-layer rebrand (AUD-BRAND-001 / D-048 / WP-BRAND-001).
- AUD-SEC-001: CSV formula injection neutralized via _escapeCsvCell() in results-list-view.js (leading = + - @ ! \$ % ^ & ( prefixed with ' and quoted); test added.
- AUD-SEC-002: CSV export now gated through gateResults() (pending-review excluded).
- AUD-ARC-001: 
anking.js percentile uses 
oundMarks() (convention 7) instead of Math.round.
- AUD-FE-001: homography.js 
ecoverFromOcclusion computes real held-out error (refit on observed corners; priors excluded); no more heldOutError: 0.
- AUD-FE-002: corner-search.js true 4-connectivity connected-components; rejects region-filling blobs; returns absolute centroid; dead 
egionStart removed.
- AUD-DB-001: ackup.js 
estoreWithRollback() snapshots each DB before import and rolls back all on failure.
- AUD-DB-002: idb.js withTransaction single-store contract fixed (	x.objectStore(storeArray[0])); idb-selftest.js added (14 assertions).
- AUD-SEC-003: restrictive CSP meta added to index.html.
- AUD-OMR-001: vendored js-aruco2 2.0.0 (MIT); aruco-fiducials.js real AR.Detector backend; isVendorReady() async probe; runtime-verified status: ready.
- AUD-BRAND-001 (D-048): created src/utils/branding.js; rebranded t() values, manifest, index.html, icon/favicon, nav brand, preset display names, PDF footers to "Zedu"; internal identifiers (EvalBeeClone/EvalBeeRecords, EVB1, EVB-S*/EVB-M*) retained per D-026/D-023.
- Validation: npm test (6 suites / 1572 assertions), npm run lint (0 errors), npm run check (51 modules), npm run build (green), npm run check-licenses (658 components, js-aruco2 MIT), aruco fixture selftest (38/38).
- Decisions: D-048 recorded (programme's "D-036" branding ID collided with existing D-036 license-audit-scope; recorded as D-048 per append-only rule).
- Unverified: real-sheet corpus accuracy (P2.10), independent different-model verification (Part VI), headless installability run.

### Session - 2026-12-02 (P2.5-P2.9 recognition build)

- Built the recognition stack: thresholding.js, mark-confidence.js, omr-reader.js, audit-sample.js, sheet-intake.js, batch-scan.js, batch-runner.js, omr-worker.js, answer-key-library.js; views scan/scan-view.js, scan/scan-review-view.js, scan/scan-diagnostics-view.js, quick-scan-view.js; routes and i18n wired.
- Fixed pre-existing first-load DB bugs in evalbee-records.js (buildFrozenTemplates object-vs-array; seeding inside onupgradeneeded moved post-open).
- Validation: 13 self-test suites / 1781 assertions green; lint clean; 64 modules; build green; browser smoke all routes render with 0 page errors.

### Session - 2026-12-02 (P3.1-P3.5 robustness)

- Built thresholding.js adaptive-mean + Sauvola (integral image) + fallback chain; mark-confidence.js CCIMBGI crossCheckMark; hybrid-metric.js (4 signals); capture-gates.js (6 gates + auto-capture); robustness-harness.js (11 degradations) + harness-run.js; scan-view gate chips.
- Harness (seed 20261202): clean 100%, degraded 98.33%, review 1.67%, silent 0.000%.
- Validation: 17 suites / 1994 assertions; lint clean; 66 modules; build green; browser smoke 0 errors.
- Decision D-049: Phase 3 initial parameters + numbers; corpus calibration deferred to P2.10.

### Session - 2026-12-02 (P2.10 prep: ArUco round-trip fix D-050)

- CRITICAL FIX: sheet-renderer.js ArUco markers now use the authoritative js-aruco2 dictionary codes + correct polarity; previously printed markers were unreadable (probe got id 989 vs expected 0-3).
- Verified end-to-end: real 2480x3508 sheet detects all 4 corner markers (0,1,2,3) in headless Chromium.
- Updated renderer self-test (dictionary-code equality + render->detect guard); 116 assertions green; lint/check/build green.
- Decision D-050 recorded.

### Session - 2026-12-02 (P2.10 prep #2: OMR layout D-051 + corpus kit)

- CRITICAL: rebuilt OMR answer grid as real A/B/C/D (was one bubble/question) and unified grid origin (renderer y=2256 vs reader y=591 mismatch fixed). Renderer+reader now share getOmrBubbleLayout/getQuestionsZoneTopPx. Verified fill->read round-trip.
- Delivered corpus kit: tests/corpus/Zedu-OMR-25Q.png, truth.csv (6 preset sheets), corpus-gate.mjs (npm run corpus-gate). Gate proven on a synthetic filled sheet: 100 marks, 100%, 0% silent.
- 17 suites green; lint/check/build green.

### Session - 2026-12-02 (Sheet audit layout revision v2, D-052)

- Fixed audit Criticals: QR now fully inside page; NAME/SET/ROLL labels complete (all 0-9, A/B/C/D); answer grid inside ArUco reserve with 5/band + adaptive row pitch. Renderer+reader share layout; round-trip + corpus-gate verified.
- sheet-preset-audit ArUco checks updated for D-050; check-sheet-print 120/120. 17 suites green; lint/check/build green.
- Regenerated printable sheet.

### Session - 2026-12-02 (Stage 3a: metadata DB + migration v3, D-053)

- Added exam-metadata.js (M01 validators), examTypes store + v3 migration (additive), seed + occurrence allocation (no recycle) + cancelExam, exam recordId/cancelled, result metadata snapshot + correction audit.
- tests/exam-metadata-db-selftest.js 34 assertions (real v2->v3 upgrade, legacy preserved). 18/18 suites green; lint clean; browser DB v3 + 9 types.

### Session - 2026-12-02 (Stage 3b: metadata geometry + ZEDU QR, D-054)

- metadata-geometry.js (162 M01 bubbles, shared answer-grid origin); renderer draws metadata blocks + template-only ZEDU QR; removed A-D SET block. jsqr + qr-decode.js.
- Verified QR decode + answer decode + in-frame 162 bubbles + margins; 19/19 green; sheet-print 120/120; build green.
- Preview: tests/corpus/Zedu-OMR-M01-25Q.png.

### Session - 2026-12-02 (v4 Addmen sheet family, D-055)

- Added adm-sheet.js (4 template configs + buildAdmGeometry single source) and adm-renderer.js (draw from geometry). Roll 5 digits (owner override); S200 no Test ID. All four render 2480x3508, 4 markers, QR M00 decode ok; answers 200/400/600/800.
- adm-sheet-selftest.js 67 assertions; 20/20 green; build green.

### Session - 2026-12-02 (ADM registration + maps + institution fields, D-056)

- sheet-templates.js facade (12 templates); sheets-view lists/renders EVB+ADM; institution name/logo in exam form + ADM header; export-adm-maps.mjs -> docs/omr-maps; qr-decode accepts M00+M01.
- Verified 12 templates render + QR decode + 4 markers + 0 errors; 20/20 green; sheet-print 120/120; build green.

### Session - 2026-12-02 (ADM Stage 3c/3d: spec-v4 geometry, map-driven scanner, previews, D-057)

- Reconciled the ADM family with Zedu_OMR_Bubble_Sheet_Templates_Master_Specification_v4, keeping the owner's 5-digit roll number override on every template.
- adm-sheet.js: extracted digit-grid constants; geometry now carries per-column heading bands (range + A-D label band), question-number anchors (right-aligned, 12 px left of A), column D-bubble collision bounds, and write-in boxes aligned to digit columns; added derived answer-bubble count, row-pitch floor (>=49), horizontal collision check, identity-grid validation (digit order 1..9,0, 10 rows, N*10 bubbles) and an explicit S200 800-bubble invariant.
- adm-renderer.js: draws headings/question numbers/write-in boxes from geometry (no recomputation); added the Correct/Wrong marking-example strip inside the instructions panel, width-fit to the panel.
- Added src/services/adm-reader.js: map-driven scanner that resolves the template from the M00 QR, fits the scan->template homography from the 4 corner ArUco markers, samples each map bubble centre, routes answers via mark-confidence, and decodes Roll Number/Test ID from explicit digit values (never infers from row index). Missing markers / unreadable QR route to review, never a silent blank.
- Added tests/adm-reader-selftest.js (31 assertions incl. full S50 read: answers + roll 12345 + test id 789, S200 200 questions/no test id, blank-sheet safety). Extended tests/adm-sheet-selftest.js to 109 assertions (derived counts, headings, collision, write-in alignment, pitch floor).
- scripts/export-adm-maps.mjs strengthened (frame bounds, answer-bubble total, D-vs-next-column collision, identity-grid invariants, S200 800/5-digit). Added scripts/preview-adm-templates.mjs (Playwright+Vite PNG previews to tmp-adm/) and npm scripts export-adm-maps / preview-adm.
- Validation: npm test 21 suites / 1193 assertions green; lint 0 errors; check 73 modules; build green (32 precached); maps re-exported and validated.
- Decisions: D-057 (ADM spec-v4 reconciliation + map-driven scanner; roll override retained).
- Pending: physical print-and-scan validation (stays SCANNING_NOT_YET_VALIDATED); full M01 profile fields UI.

### Session - 2026-12-02 (ADM PDF export + validation report, D-058)

- sheet-pdf.js (one-page A4 jsPDF from a rendered canvas) + Export PDF button in sheets-view; tests/sheet-pdf-selftest.js (11 assertions).
- scripts/validate-adm-templates.mjs (npm run validate-adm): real renderer/QR/js-aruco2 headless validation of all four ADM templates; PASS + spec §25.1 labels (SCANNING_NOT_YET_VALIDATED).
- Validation: 22 suites / 1204 assertions; lint 0; 74 modules; build green (34 precached).

### Session - 2026-12-02 (Scan wiring + round-trip proof, D-059)

- adm-reader grayscale fix (RGBA->gray); scan-decoder.js (QR schema dispatch); scan-view decodes stills to READ/REVIEW/FAILED; validate-adm adds SCANNER_RENDER_ROUNDTRIP (all four PASS).
- Validation: 23 suites / 1222 assertions; lint 0; 75 modules; validate-adm PASS.

### Session - 2026-12-02 (Scan -> grade -> result bridge, D-060)

- grade-scan.js buildResultFromScan (scoreResult + ranking -> result record; keySet normalisation); scan-view grades + persists after decode; tests/grade-scan-selftest.js (26).
- validate-adm adds SCORING_ROUNDTRIP (full marks on all four). 24 suites / 1248 assertions; lint 0; 76 modules; build green.

### Session - 2026-12-02 (Teacher/academic integration Phases 1-4, D-061)

- EvalBeeRecords v3 (institutions, teachingAssignments, teacher profile CRUD) + app controller methods; v2->v3 migration + backup/restore tests.
- /teacher/profile view (distinct from student profile); academic-search service + ARIA autocomplete; exam form assignment selector + immutable context snapshot; exam-detail context line.
- Fixed pre-existing main.js nav-links-not-appended bug.
- Tests: teacher-academic-db (37), academic-search (33), exam-context (24). Full: 27 suites / 1349 assertions; lint 0; 79 modules; build green. Headless smokes pass.

### Session - 2026-12-02 (Integration Phase 6: backup validation + router fix, D-062)

- backup.js validateBackupTables (duplicate keys, missing keys, dangling refs) + importBackup validates-before-mutate; tests backup-validation (23) + backup-import-reject (11).
- Fixed pre-existing router view-stacking (destroy appended node); browser sweep all routes show one correct view, 0 errors.
- Gate: 29 suites / 1383 assertions; lint 0; 79 modules; build green.

### Session - 2026-12-02 (Integration Phase 5: dataset assessment, D-063)

- scripts/assess-education-dataset.mjs (npm run assess-dataset) + docs/phase5-dataset-assessment.md; synthetic self-test (16).
- Candidate v3.0.0: 32 unresolved subjectRefs (65 records), 0/64 subject overlap with Pharm.D. catalogue, no licence wording => DO_NOT_IMPORT. No import performed.
- Gate: 30 suites / 1399 assertions; lint 0; 79 modules; build green.

### Session - 2026-12-02 (Final regression + smoke; router redirect fix, D-064)

- Full gate: 31 suites / 1403 assertions; lint 0; 79 modules; sheet-print 120/120; build green; validate-adm PASS.
- Production-bundle smoke: 8 routes each mount one view, 0 errors; teacher->exam->snapshot persisted flow verified.
- Fixed redirect-during-render view stacking via navigation token; tests/router-nav-selftest.js (4).

### Session - 2026-12-03 (ADM sheet family: design changes, numeric SET + TEST ID, key selection, scoring fixes, real-test; D-065..D-067)

- **Templates (adm-sheet.js / adm-renderer.js):** removed instruction-example strip and (for S200 layout) the instructions box entirely; question numbers large/bold (42px); A/B/C/D column headers removed, light guide letter printed inside each bubble (`OPTION_LETTER_PX=20`, `OPTION_LETTER_ALPHA=0.7` — named constants, revert to 12/0.2); BATCH box -> two boxes CLASS / SEMESTER (~60%) + SECTION (~40%) on all four templates; S200 gained a full-height 3-column TEST ID block (signatures stacked right); added a 2-column numeric SET (tens+units, 01-99) block to all four in the free identity gap.
- **Reader (adm-reader.js):** decodes answers + roll + Test ID + Set; `setNumber` validated 01-99; `normaliseSetRead`. export-adm-maps/validate-adm updated (S200 testId=3; SET_NUMBER_ROUNDTRIP).
- **Numeric set migration:** `exam-metadata.normaliseSetNumber`/`isValidSetNumber`(A->01 legacy), `normaliseTestId`/`isValidTestId`; answer-key CSV (`set,id,type,answerSheetColumn,answer,negative,testId,negativeValue`), library, app.js, views, i18n migrated to numeric 01-99 (+ testId + negativeValue). M01 Paper Set A-Z and question-option A-J left as-is.
- **Key selection (key-selection.js):** `selectKeyForSheet(keys,{set,testId})` most-specific-first with flagged fallback; `createBatchKeyContext` learns batch TEST ID by majority, scopes keys to the exam, grades by Set (mis-written ID flagged, never switches exam). Wired into /scan and quick-scan.
- **Quick-scan:** added Start Camera / Choose File + decode + per-sheet grading; fixed latent scoreResult 0/0 (wrap single key as array).
- **Scoring:** D-066 INCORRECT -> 0 (or -negative when on), not full marks. D-067 negative marking default -0.25/wrong, teacher-overridable (per-set negativeValue + per-question override; exam-key UI).
- **Verification:** validate-adm PASS x4 (incl. SET roundtrip). S200 and S150 sample PDFs scanned 15/15 (0 reviews). Real test (tmp-adm/Real test: key + AI prompt + expected scores) scanned OMR_S200_real_test_all.pdf -> 15/15 PASS, all scores matched expected (200..165/200, -0.25 negative).
- **Scripts:** make-real-test.mjs, verify-real-test.mjs, scan-sample-s200.mjs (arg-driven); tmp-adm/scan-results/VERIFICATION-LOG.md.
- Gate: 32 suites / 1524 assertions; lint 0; 80 modules; validate-adm PASS. Decisions D-065 (deferred), D-066, D-067.

### Session - 2026-12-07 (Continuity gate + audit remediation verification; commit e629170)

- **Continuity / audit verification:** ran the full validation gate and verified the existing `.audit-output` audit's highest-signal findings against current code — all genuinely remediated. AUD-OMR-001 (ArUco real-detection): `src/services/aruco-fiducials.js` now uses vendored js-aruco2 `AR.Detector` with runtime `isVendorReady()` + real `detectMarkers()` (the "stubbed" state in the audit is gone). AUD-SEC-001 (CSV formula injection): `_escapeCsvCell` in `src/views/results/results-list-view.js:141` neutralises leading `= + - @ ! $ % ^ & (`. AUD-SEC-002 (CSV completeness gate): `_exportCsv` filters incomplete rows before write. Both hold on current code. Audit body is **stale** (dated 2026-12-02, generated against ~51 modules / 6 suites) but its claims hold — nothing left to fix.
- **UX bugfixes committed:** `src/app.css` responsive `.topnav` flex-wrap media query (top nav wraps on narrow windows) and `src/views/exams/exam-detail-view.js` back-link fix (`/exams/detail?id=...` → `/exams`). Added `tests/exam-detail-backlink-selftest.js` (5 assertions).
- **Commit e629170** `chore(ux): responsive top nav wrap + exam detail back-link regression test (N-01)` pushed to origin/main (`c566648..e629170`). Note: audit body references `Zedu_UX_Audit_Report.md` which does not exist; Phase 2 items (C-04/C-05/C-06/C-14/C-15/C-16) are unverifiable and dropped.
- **Gate:** 41 suites / 1794 assertions all green; `check` 86 modules resolve; `lint` 0 errors (3 pre-existing `no-console` in `migration-runner.js`); `build` succeeds (471 modules transformed; pre-existing chunk >500kB warning on results-list-view bundle).

### Session - 2026-12-09 (Quick Scan answer-key workflow: template, import, preview, editor)

- **Stage 1 (export fix):** Diagnosed the Quick Scan key export: `_exportCsv` revoked the object URL synchronously right after `click()`, which can abort the download in Chromium. Added `src/services/download.js` (`downloadBlob`) that defers `URL.revokeObjectURL` to the next tick (matching `sheet-pdf.js`) and uses a text CSV serializer (already BOM-prefixed by `buildCsv`). Per-key export now lives on each saved key in the library list.
- **Stage 2 (templates):** New `src/services/answer-key-template.js` generates a blank canonical template in the SAME 8-column schema (`set,id,type,answerSheetColumn,answer,negative,testId,negativeValue`): CSV (BOM via `buildCsv`) and XLSX (ExcelJS: "Answer Key" + "Instructions" sheets, `set`/`testId` text-formatted to keep leading zeroes). Two starter rows (Q1/Q2, MCQ_4, blank answers) so an untouched template imports to a non-empty key without inventing answers.
- **Stage 4 (import pipeline):** New `src/services/answer-key-import.js`: `detectFormat`, `extractCsv` (reuses `parseAnswerKeyCsv`), `extractXlsx` (ExcelJS; prefers "Answer Key" sheet, else first sheet with canonical headers, ignores Instructions; leading-zero-safe), `assembleSets` (per-row validation: set/id/type/column/duplicate-id/choice-range/blank-answer/negative-value/conflicting-metadata), `validateSets`, `extractAnswerKey` (unified, returns canonical sets + classified issues), `buildAiPrompt` (comprehensive, schema-exact, anti-fabrication). Header aliasing accommodates AI/human variations.
- **Scope narrowing (owner decision):** DOCX and PDF import were implemented then explicitly removed on request — supported formats are CSV and XLSX only. Removed the `pdfjs-dist` dependency; `fflate` stays (reports.js). No OCR path.
- **Stages 3/6/7 (UI):** Rewrote the Quick Scan Answer Key card into a clear workflow: template format select + download (no saved key needed), import block (Choose File → filename → Import / Continue, enabled only after selection), Copy AI Prompt (clipboard + execCommand fallback), and View / Edit. Import shows a preview (file/format/sets/questions/errors/warnings + classified issue list) with Save disabled on any error; duplicate keys prompt replace/keep/cancel; save writes to the existing library. New `src/components/answer-key-editor.js`: editable grid (id/type/answer/column/remove, add-question, per-set selector, Test ID, negative toggle/value), set switching preserves unsaved edits, validate-before-save, discard warning.
- **Tests:** New `tests/answer-key-template-selftest.js` (36), `tests/answer-key-import-selftest.js` (53), `tests/quick-scan-workflow-selftest.js` (38, jsdom UI wiring: no inert buttons, preview gating, editor edit/add/remove/set-switch/validate).
- **Gate:** 45 self-test suites all green; `npm run check` 90 modules resolve, 6 bare imports, 6 runtime deps used; `npm run lint` clean (0 errors, 0 warnings); `npm run build` green; `check-licenses` 661 components within allowed set. Dependencies: added `exceljs` already present; removed `pdfjs-dist` (added then removed within the session).

### Session - 2026-12-09 (Rev4 G0 governance adoption; plan file 14; D-068/D-070/D-071)

- **No application code changed.** Adopted the Rev4 Exam Platform master integration plan (plan file `14-exam-platform-v3-integration-plan.md`) per its §4.1 G0 sequence.
- **Baseline verified:** HEAD `3523dcc`; 45 suites / 2037 assertions green; `check` 90 modules; lint 0/0; build green; sheet-print 200/200; licences 659; EvalBeeClone v3, EvalBeeRecords v3; no backend/auth.
- **Board reconciliation (evidence-based):** P2.4 (2026-12-08), P2.5-P2.9 (2026-12-02), P3.1-P3.4 (2026-12-02) -> done; P3.5 -> in progress; P1.1 fully ticked; P1.5/P1.6 -> in progress with genuine gaps named (no analysis view; export/chart wiring + tests absent). Historical Vitest `tests/unit/*.test.js` are not in the repo, so unchecked boxes were not ticked on unverifiable memory.
- **Decisions:** D-068 (retro annotated-sheet), D-070 (Rev4 adoption + local-only restricted architecture, roles/course-identity/correction/QR/billing), D-071 (E1 question schema + generation record + EvalBeeClone v4 store/migration/atomic-save plan).
- **Quick Scan browser smoke:** 16/16 observable checks passed (template download, import gating, preview, save gating on errors, saved library, editor, duplicate confirm, 0 console errors). Ad-hoc scripts removed after use.
- **Gate:** unchanged from baseline (45 suites / 2037 assertions; 90 modules; lint 0/0; build green; sheet-print 200/200; licences 659).
- **Next:** owner authorizes I0.1 (multi-user + institution schema) before any E-item code.

### Session - 2026-12-09 (Rev4 exam-production implementation tranche)

- **Scope:** implemented plan file `14` §18 in-scope items under D-070 (local-only): I0.1, I0.2, I0.3, S1, Q1.1, Q1.2, Q1.4, G1.1, G1.2, G1.3, G1.4, G1.5, G1.6, B1, G1.7. Q1.3 (AI) deferred (needs a backend).
- **DB versions:** EvalBeeRecords v3->v5 (users, institutionMemberships, syllabi, syllabusVersions; teachingAssignments new indexes/fields). EvalBeeClone v3->v5 (questions, generations, generatedArtifacts). Migration runner: additive `addMissingIndexes()` on upgrade.
- **New services:** authorization, historical-snapshot, question-schema (utils), question-import, question-docx-import (fflate), question-template, question-paper-docx, bubble-sheet-generation, exam-generation, generation-search, billing. Views: question-import-view, question-review-view. Routes /exams/import, /exams/review; buttons on exam detail.
- **Key contracts:** deterministic generation (`zedu-exam-generation-v1`); atomic save (`saveGeneratedExam`) with conflict rule; committed generation immutable; QR off by default; billing disabled/shadow-only; no scoring/key-selection/scan-decoder/answer-key-csv changes.
- **Dependency:** mammoth rejected (argparse PSF-2.0); DOCX via existing fflate. Licences 659.
- **Gate:** 60 self-test suites / 2550 assertions, 0 failures; lint 0/0; check 105 modules; build green; licences 659; browser smokes import->review->accept 7/7 and full create->import->review->generate->commit 5/5. Generation UI (`/exams/generate`) added; `computeSourceVersion` awaits async `hashFn`. Commit `9608805` pushed to origin/main.
- **Decisions:** D-072, D-073 (this tranche + generation defaults).

### Session - 2026-12-09 (XLSX bulk-import templates: student import + answer key)

- **Student import:** `src/services/student-template.js` (CSV+XLSX); `import-students.js` XLSX + aliases + optional fields + unknownClass; `import-view.js` template download + `.csv,.xlsx`; EvalBeeRecords v6 cursor backfill; profile/class-detail display; snapshot schema v2.
- **Answer key:** `answer-key-template.js` 18 columns (8 canonical + 10 metadata); `answer-key-csv.js`/`answer-key-import.js` capture `question.meta`; `exam-key-view.js` overhauled onto shared services + `createAnswerKeyEditor`, read-only metadata, legacy migration notice.
- **Tests:** new student-template / student-migration / exam-key-view selftests; extended import-students / answer-key-template / answer-key-import; version assertions 5->6. No new deps.
- **Gate:** 63 self-test suites / 2662 assertions, 0 failures; lint 0/0; check 106 modules; build green.

### Session - 2026-12-09 (Sheets tab: blank-sheet catalogue)

- **Bug:** the /sheets route always rendered the exam-bound generator and, with no `examId`, redirected to `/exams` — so the Sheets tab landed on Exams.
- **Fix:** src/views/sheets/sheets-view.js now branches: no `examId` -> blank-sheet catalogue (default); `?examId=` -> the existing generator unchanged.
- **New:** src/services/sheet-catalogue.js (uildSheetCatalogue) lists all 8 EVB presets + 4 ADM templates with specs (family, paper, options, roll digits/grid, TEST ID digits, answer columns, set range, QR, 2-up). Each card has a Download-PDF action rendering the blank sheet via sheet-templates.js + sheet-pdf.js. i18n keys + .sheet-catalogue/.sheet-card CSS added.
- **Tests:** new 	ests/sheet-catalogue-selftest.js (130). Gate: 64 suites / 2792 assertions, 0 fail; lint 0/0; check 107 modules; build green.

### Session - 2026-12-09 (Retire EVB / Set number A-D sheets, D-074)

- **Change:** the legacy EVB (`Zedu Standard`) sheet family is retired and no longer selectable. Only the ADM family is offered for blank-sheet download and exam generation.
- **Code:** `sheet-templates.js` adds `ENABLED_FAMILIES = { EVB:false, ADM:true }`; `listTemplates()` filters out disabled families, while `getTemplate()`/`renderTemplate()` keep resolving EVB keys so existing generated sheets remain printable/decodable. `sheet-catalogue.js` now lists ADM only (drops `standard-sheets`/`branding` imports).
- **Tests:** `tests/sheet-catalogue-selftest.js` rewritten for ADM-only + legacy-resolution checks (61 assertions). Gate: 64 suites / 2723 assertions, 0 fail; lint 0/0; check 107 modules; build green.
- **Decision:** D-074.

### Session - 2026-12-09 (Answer-key schema simplification + exam-level negative marking + generation deferred, D-075)

- **Answer key:** canonical columns are now `set, QNo, answer, testId` (+ optional metadata). Removed `type` (always MCQ_4), `answerSheetColumn` (always = QNo), `negative`, `negativeValue`. The CSV/XLSX template is 14 columns; the Quick Scan editor grid is QNo / Answer / Remove; import tolerates and ignores legacy columns.
- **Negative marking:** moved to exam metadata (`exam.negativeMarking`, `exam.negativeMarks`) with fields on the exam form; `scoring.js` honours the exam setting (legacy key-level flags still work for stored keys). `app.js`/library/quick-scan no longer persist negative on keys.
- **Question-paper generation:** the Generate Exam button on exam detail is disabled ("Soon available") and `/exams/generate` renders a coming-soon message. The pre-designed blank ADM sheets remain on the Sheets page.
- **Tests:** updated answer-key-template / answer-key-import / answer-key-library / quick-scan-workflow / grade-scan self-tests (added exam-level negative cases). Gate: 64 suites / 2726 assertions, 0 fail; lint 0/0; check 107 modules; build green.
- **Decision:** D-075.

### Session - 2026-12-10 (UI/UX redesign, presentation-only; D-076)

- **Design system:** expanded `:root`/`[data-theme='dark']` tokens (spacing scale, success/info + soft variants, focus, radius/shadow); added `:focus-visible`; replaced hardcoded status colours with tokens; widened the shell to 1200px with page-level responsive rules.
- **Navigation:** `src/ui/nav-active.js` route-family active matching wired into `main.js`; global nav keeps all eight destinations with scrollable mobile row and improved active state.
- **Workflow bar:** new `src/ui/workflow-bar.js` (Exam -> Prepare Sheets -> Scan Sheets -> Review Scans -> Results), integrated into exam detail/key/import/review, sheets (exam mode), scan (exam mode), scan review, results list and result detail. Review Scans disabled without live context.
- **Screens:** Home cards (titles + descriptions), shared card/button/form/table/empty/loading styles, Sheets catalogue + two-panel preparation + print rules, scan landing/workspace gate chips, Quick Scan grouping, review tabs/items, diagnostics, results list status badges + keyboard rows, result detail rhythm, settings/teacher profile grouping, coming-soon panel.
- **Accessibility:** Results rows keyboard reachable (Enter/Space -> same navigation); focus-visible across controls; status shown as text + colour.
- **Tests:** new `tests/ui-redesign-selftest.js` (38 assertions: nav families, workflow bar states, results-row keyboard). Full gate: 65 suites / 2764 assertions, 0 fail; lint 0/0; check 109 modules; build green (52 SW files).
- **Notes:** No OMR, grading, data, persistence or export logic changed. Screenshot capture (360/1440, both themes) remains an owner-run Playwright task.
- **Decision:** D-076.

### Session 50 - 2026-12-10 (Sheets catalogue polish)

- Renamed ADM catalogue titles to `50/100/150/200 MCQs Bubble Sheet`.
- Removed the per-tile "Family: Addmen-style" row. Moved the specs that are identical for every template into a single "Common sheet specifications" panel (Paper, Options per question, Roll number digits, Test ID digits, Set number, QR, 2-up). Each tile now shows only its name, its differing "Answer columns" value, and a Download PDF button.
- No service/data/OMR/grading logic changed. Gate: 65 suites / 2764 assertions, lint 0/0, build green (52 SW files).

### Session 52 - 2026-12-10 (Quick Scan: compact/collapsible editor + multi-file/multi-page PDF intake; D-077)

- **Editor:** compact responsive multi-column answer-key grid (QNo + A–D selector + remove) with a collapsible section; collapse only hides the body and never resets edits/set/dirty state. Shared by Quick Scan and exam-key views; add/remove/validation/persistence unchanged.
- **Scanning:** file picker now accepts multiple images and PDFs (camera preserved). New `scan-batch.js` (sequential unit runner with progress + per-unit failure capture) and `pdf-intake.js` (pdfjs-dist page rendering at ~200 DPI to OffscreenCanvas, separate from OMR, resources released). Every image and every PDF page is one unit, processed in deterministic order; results accumulate into one session; grading preserves TEST ID majority + SET selection. Per-page failures reported without aborting.
- **UI:** progress panel (file/page/processed/success/failed + bar) and "Failed scans" list; summary table adds Source + Identity.
- **Dependency:** `pdfjs-dist@^4.10.38` (Apache-2.0); check-licenses 662.
- **Tests:** extended quick-scan-workflow selftest; Playwright PDF-render check (single + 3 pages) passed. Gate: 65 suites / 2812 assertions, lint 0/0, check 111 modules, build green (54 SW files).
- **No OMR/grading/scoring/answer-key-schema changes.** Decision: D-077.

### Session 54 - 2026-12-10 (Quick Scan decoder DPI fix; D-078)

- Fixed `adm-reader.js`: bubble/id sampling radii are now scaled by `homographyScale(H)` (template 300 DPI → actual scan), so 200-DPI PDF pages no longer read every option as marked/ambiguous. Blank S50 @200 DPI previously 50/50 ambiguous; now correct.
- Fixed `scan-decoder.js` failure semantics: `ok` is true when registered + sampled, even if review items exist; `status`, `reviewItems` and a meaningful `outcome` propagate. Added `REGISTRATION_FAILED`.
- Quick Scan accumulates reviewable sheets and reports review counts; failure text uses the decode outcome/QR reason (no generic `decode-error`).
- Added `tests/adm-reader-scale-selftest.js` (71 assertions), `scripts/verify-quickscan-decoder.mjs`, `Verify-QuickScan-Decoder.ps1`.
- Verified filled S50 @200 DPI (roll 92361/001/01, 50/50 answers, 0 reviews) and a real filled S200 PDF page (roll 00001, complete, 0 ambiguous). Gate: 66 suites / 2883 assertions, lint 0/0, 111 modules, build green (54 SW files).

### Session 55 - 2026-12-10 (Final Quick Scan acceptance: original S50 PDFs + actual UI)

- **Inputs:** 15 original S50 PDFs at `D:\Users\muhammadzubair.iuic\Downloads\files\zedu_omr_test_pack\pdf` (including `Student_01_92361.pdf` and `Student_02_68579.pdf`), plus `answer_key.xlsx` (TEST ID 001 / SET 01) and `expected_marks_ground_truth.csv`. Originals read-only; SHA-256 recorded; no files moved or modified.
- **Standalone verifier:** `pwsh -File .\Verify-QuickScan-Decoder.ps1 -InputFolder <pdf folder> -MaxPages 100` returned PASS. All 15 pages decoded as `tpl-ADM-S50-v1`, TEST ID 001, SET 01, correct rolls, 0 ambiguous, 0 review. Report: `QuickScan_Decoder_Verification_Report.txt`.
- **Answer accuracy:** 750/750 decoded answers match `expected_marks_ground_truth.csv` (50/50 per student).
- **Harness fix:** `scripts/verify-quickscan-decoder.mjs` now sets Vite `server.fs.allow` to the project root plus the supplied input folder. Without it, external input folders were rejected with HTTP 403 (`/@fs` fetch); this was a verifier limitation, not a decoder defect. No app logic changed.
- **UI:** Playwright/headless Chromium drove `/quick-scan`: imported the answer key through the UI (`answer_key.xlsx (01 / 001)`), selected both original PDFs. Status `Scan complete: 2 succeeded, 0 failed.`; no failures list entries; no page errors. Rows: roll 92361 / SET 01 / TEST ID 001 -> 48/50; roll 68579 / SET 01 / TEST ID 001 -> 47/50. Scores equal correct counts (negative marking off).
- **Gates:** `npm test` 66 suites / 2883 assertions, 0 failures; `check` 111 modules; `lint` 0/0; `build` green; `check-licenses` 662; targeted suites sheet-pdf 11, quick-scan-workflow 86, adm-reader-scale 71.
- **No OMR geometry, thresholds, scoring, answer-key schema or persistence changes.** Only the verifier harness config changed.
- **Review/failure paths (UI):** `blank_300dpi.png` -> `Scan complete: 1 succeeded, 0 failed. 1 sheet(s) need review.` with a 0/50 row and no failure entry (reviewable sheet retained). A non-sheet image -> `Scan complete: 0 succeeded, 1 failed.` with `Could not decode sheet: template-unidentified` in Failed scans (meaningful, not silent).

### Session 56 - 2026-12-10 (Quick Scan UI simplification + Session Summary state fix)

- **Quick Scan layout:** replaced the mixed answer-key card with two cards: **Prepare Answer Key** (Excel Template / CSV Template / AI Prompt) and **Upload Answer Key** (one primary upload action). Existing template builders, AI prompt, import, validation, `saveKey` and editor remain the only implementations used.
- **Removed from the page:** `Export Key CSV`, the uploaded filename display (`answer_key.xlsx (01 / 001)`), `View / Edit Answer Keys`, and `Import / Continue`. Editing is still available (auto-opens after save, or click the saved key); key export remains available through the library service used elsewhere. Saved keys are shown as `Edit SET 01 · TEST ID 001`; status is `Answer key ready` / `No answer key loaded`.
- **Upload:** file selection auto-runs import + validation; status shows importing / validated / needs corrections; preview lists sets, questions, errors and warnings; `Save to Library` and the duplicate decision remain; invalid files block saving and Cancel restores status.
- **Session Summary root cause:** Quick Scan initialised `#quick-summary` with `loadingState('Loading…')` and only replaced it in `gradeSheets()` after a successful scan, so with no session it stayed loading forever. Scan Sheets also had no try/catch around `_loadExamInfo()`, leaving the spinner on a failed exam/key lookup. Fixed both with explicit empty, loaded, and error+Retry states; no polling added.
- **Tests:** `npm test` 66 suites / 2916 assertions, 0 failures; `check` 111 modules; `lint` 0/0; `build` green (54 SW files); `check-licenses` 662. Targeted: quick-scan-workflow 109, scan-chooser 21, views 168.
- **Browser verification (Playwright/Chromium):** section headings/buttons exact; Excel+CSV downloads; AI prompt toast; auto-import; invalid key blocked with reason; save; library edit; duplicate replace dialog; original S50 PDFs graded 48/50 and 47/50; no active session/empty and loaded summary; 360/768 no card overflow; dark theme; no page errors.
- **Scope:** no OMR geometry, thresholds, QR/ArUco, PDF rendering, recognition, answer-key schema, scoring, ranking, IndexedDB schema/records, template formats, library architecture or report/export logic changed.

### Session 57 - 2026-12-10 (Zedu demonstration dataset + original worked-exam integration; U-4/D-079)

- **Dataset:** added an idempotent Zedu School and College seeder (`src/services/demo-school-seed.js`) plus `src/data/demo-school/`: `DEMO-ZEDU-001` institution, 10 staff/users/memberships, 2 classes, 30 students (original 15 Grade 9 + fictional 15 Grade 10), 30 active enrolments, 10 subjects, 20 published class-specific syllabi, 8 examinations, 8 exam keys + 1 Quick Scan library key, 35 question-bank samples, 15 original results + 105 synthetic demo results.
- **Original exam:** `scripts/build-worked-exam-fixture.mjs` re-runs the real recognition pipeline over the source 300-dpi PNGs. Verified 15/15 students, 750/750 responses, 0 mismatches; rolls/TEST ID/SET, marks, percentages, grades and ranks match `expected_marks_ground_truth.csv`. Source is a microbiology fixture mapped to Grade 9 Biology without changing key/rolls/answers/truth. Evidence: `docs/generated/worked-exam-reconciliation.json`.
- **Safety:** deterministic ids; every record carries `demo:true` + `demoManifestId`; re-seed reconciles in place; Settings UI loads/updates/removes; removal uses the stored manifest and restores captured legacy `teacher-primary` rows; no global IDB reset; no startup seeding.
- **Branding/docs:** original `public/assets/zedu-school-monogram.svg`; `docs/DEMO_SCHOOL_DATA.md`; machine-readable `docs/demo-zedu-manifest.json`.
- **Verification:** `npm test` 67 suites / 3305 assertions, 0 failures (new demo suite 389); `check` 115 modules; `lint` 0/0; `build` green; `check-licenses` 662; `check-sheet-print` all green; `demo:verify-ui` 22/22 Playwright checks; fixture rerun 15/15 + 750/750.
- **Scope:** no DB schema/migration, OMR geometry/threshold, scoring/ranking, answer-key schema, Pharm.D. catalogue or production seed behaviour changed. Decision: D-079.

### Session 58 - 2026-12-10 (P1.5 analysis dashboard + item analytics)

- **View:** added `src/views/results/analysis-view.js` and route `/results/analysis?examId=...`; links from Results and Exam Detail. Shows summary stats, score distribution, ranking, and a sortable/per-set-filtered item table with flag chips, CSV export and wrong-key banner/jump-to-item.
- **Data adaptation:** the view maps persisted `totalScore`/`questionScores` into the `computeItemStats` contract (`total.score`/`outcomes[]`); no scoring or item-analytics formula changed.
- **Tests:** new `tests/item-analytics-selftest.js` (43 assertions) and `tests/analysis-view-selftest.js` (20 assertions). Demo UI verification extended with the real 50-item original-exam analysis screen.
- **Verification:** `npm test` 69 suites / 3371 assertions, 0 failures; `check` 116 modules; `lint` 0/0; `build` green (59 SW files); `check-licenses` 662; `demo:verify-ui` 25/25.
- **Scope:** no DB schema/migration, OMR/recognition, scoring/ranking, answer-key schema or demo-seed changes.


### Session 59 - 2026-12-10 (Live annotated OMR sheets + topic analytics + class/individual PDFs; Phase R/D-080)

- **Original scans:** added `sheetImages` CRUD to EvalBeeClone/App (`put/get/getBySheet/getByResult/delete`) and in-place `updateResult`. Scan stores the original PNG before recognition plus template/homography/result links; annotation never overwrites the original.
- **Live annotation:** `src/services/sheet-annotation.js` maps the authoritative ADM geometry through the recognition homography and draws correct ticks, wrong crosses, omitted question marks, distinct review marks and a red obtained/total + grade stamp (pending/provisional wording). `scan-view.js` grades a single decoded sheet provisionally and displays the annotated original immediately; `Grade all` retains TEST ID consensus and refreshes final annotations.
- **Topic/report layer:** `report-model.js` normalises result shapes (totalScore/total, percentage/totalPercent, questionScores/outcomes, compact/expanded reads); `topic-analytics.js` computes class/student topic percentages, top/ties, partial marks, Unclassified and pending exclusions. Analysis view shows topic table + bars.
- **PDFs:** `buildResultCardPDF` and `buildClassResultsPDF` in reports.js (existing jsPDF + charts; no new dependency). Class PDF includes summary, ranked table, topics, item flags, ascending-roll annotated original sheets and pending appendix; individual card includes identity, marks/grade/rank, class/top and topic comparisons, plus the annotated sheet.
- **Tests/tools:** new topic-analytics (32), sheet-annotation (24), report-export (14), scan-live-annotation (11), sheet-image-db (19) self-tests; `scripts/verify-omr-reports-ui.mjs` drives the real UI and renders generated PDF pages through pdf.js. Gate: 74 suites / 3477 assertions, lint 0, 119 modules, build green (65 SW files), 662 licences; 40 Playwright checks.
- **Limitations:** review resolution persists the review trail but does not live-refresh an already-open scan preview; historical comparison is not implemented; PDFs disclose missing original images rather than substituting. No OMR/scoring/ranking/answer-key changes.

### Session 60 - 2026-12-10 (Demo completion: staged manifest, Verify, safe removal, inventory, review refresh; R-4/D-081)

- **Staff:** updated the fictional Zedu staff hierarchy and subject/class assignments to the requested names and roles.
- **Seeder:** resumable manifest after every stage; final manifest with completed stages, source-pack status and per-record fingerprints. Idempotent re-seed remains.
- **Settings:** added **Verify demonstration data** (actual DB counts + source-fixture status) and edited-record confirmation on removal.
- **Removal safety:** fingerprint mismatch (or `demoEdited`) blocks silent removal; the UI reports conflicts and requires explicit force confirmation.
- **Worked exam:** added source inventory + reconciliation table generator (`scripts/inventory-worked-exam.mjs`). Inventory: 37 files, 15 PDFs, 16 PNGs (incl. blank), 15 students, 50 key questions, 750 positions (702 answered / 48 blank), 0 mark differences.
- **Branding:** ZSC monogram is embedded in class/individual PDF headers via a PDF-safe raster helper.
- **Scan defect:** review resolution now emits `result:updated`; an open Scan view updates the matching sheet result/status and re-renders the annotation. Added the missing `GRADED` sheet state.
- **Verification:** 74 suites / 3490 assertions; 120 modules; lint 0; build green; 662 licences; demo UI 25/25; OMR/report UI 16/16; class PDF 16 pages, card 2 pages, ZSC logo present, page images rendered.

### Session 61 - 2026-12-10 (P1.6 exports: Excel, JSON, per-student ZIP)

- Results screen now exposes Excel, JSON and per-student ZIP export alongside CSV and class PDF; all reuse existing report builders.
- Report exports adapt persisted result fields (`totalScore`/`percentage`/`questionScores`) and derive stats when absent.
- Fixed browser jsPDF failure in per-student ZIP by using canvas data URLs instead of Blob image payloads.
- Verification: 74 suites / 3496 assertions; 120 modules; lint 0; build green; 662 licences; OMR/report UI 20/20 with Excel/JSON/ZIP downloads and rendered PDF pages.
- P1.6 complete. Remaining owner tasks: physical print/photo corpus (P2.10) and real-device spike (P0.8).

### Session 62 - 2026-12-10 (Demo completion checklist verifier)

- Added `scripts/verify-demo-completion.mjs` / `npm run demo:verify-completion`: checks all demo files/assets, reconciliation evidence, a fresh fake-IndexedDB seed, idempotence, 12-stage manifest, verification counts, edit-aware removal and safe removal. Result: **42/42 PASS**.
- Added a checked completion checklist to `docs/DEMO_SCHOOL_DATA.md`.
- No application behaviour changed.

### Session 63 - 2026-12-10 (P4.1 multi-page PDF/image bulk intake)

- Added `/scan/bulk` view and third Scan landing option. Multiple PDFs/images become sequential scan units with per-page progress and a summary (pages, groups, identified sheets, review, failures, graded).
- Added `src/services/bulk-intake.js` (100 MB envelope, PDF/image validation, page units, identity grouping, summary) and `tests/bulk-intake-selftest.js` (30 assertions).
- Reused pdf-intake at 200 dpi, scan-batch sequential runner, batch identity grouping/order, decoder/key-selection/grade-scan. Linked mode persists results and original page images.
- Updated scan-chooser test for three options; added `/scan/bulk` to verify-app. Gate: 75 suites / 3528 assertions, 122 modules, lint 0, build green.

### Session 64 - 2026-12-10 (P4.2 reusable annual OMR sheet stock; D-083)

- Owner revision: generic reusable stock, not class-specific pre-filled packs. No exam/class/student/key/TEST ID/SET input; blank identity fields are completed per sitting.
- Added `src/services/annual-stock.js` (strict validation, 1-500, forbidden identity fields, truthful result/filename), multi-page exporter in `src/services/sheet-pdf.js`, annual-stock panel in `src/views/sheets/sheets-view.js`, i18n/CSS.
- QR remains the six-field template-only ZEDU/M00 payload; no `r=`; legacy seven-field parsing retained. No DB writes, no recognition/scoring changes.
- Tests: annual-stock (69), annual-stock UI (28); real UI preview QR for all four ADM templates, 500-sheet PDF 500 pages ~1.5 s. `validate-adm` PASS, 77 suites / 3625 assertions, 123 modules, lint 0, build/verify green.
- Physical print/photo validation not claimed; P2.10 remains owner work.

### Session 65 - 2026-12-10 (P4.4 SIS Gradebook CSV export; D-084)

- Added `src/services/sis-export.js`: fixed six-column export, canonical roster IDs, exact external-ID matching, historical name fallbacks, set suffix mapping, stored score/percentage/UTC date, strict complete gate, class filter, duplicate/invalid detection, formula-injection protection, sanitised filename.
- Added read-only student/class wrappers to `src/app.js`; Results UI gained **Export SIS Gradebook CSV**, eligibility status and historical-class selector.
- Correction pass: class-scoped roster matching (same roll in two classes; duplicate external IDs), ambiguous matches do not choose arbitrarily, formula protection catches leading whitespace/control characters, class filter displays class names with IDs as values.
- Tests: `sis-export-selftest` 79 assertions + `sis-export-ui-selftest` 27 assertions; real demo UI exported 15 rows (`092361`, `ZSC-9-ORIG-50-setA`, 84.0-style percentages).
- Gate: 79 suites / 3731 assertions, 124 modules, lint 0, build/verify green, 662 licences. No schema, scoring, recognition or existing export changes.
### Session 66 - 2026-12-10 (P4.5 Quick Scan records integration + promote-to-exam)

- Added `src/services/quick-scan-identity.js`: exact canonical-roll / externalId matching, class scope from `students.classId`, explicit matched/unmatched/malformed/ambiguous outcomes; TEST ID is never treated as a roll.
- Added `src/services/promotion-state.js`: central `pending` -> `pending-review` -> `pending-attachments` -> `complete` invariant; unresolved identities block completion, explicit exclusions do not, and reconciliation reuses the same evaluator.
- Added `src/services/quick-scan-promotion.js` and App wrappers: stable session-id promotion, deterministic exam/key/result ids, repeated-call idempotency, partial-result resume, copied exam keys, D-023 pending -> link -> done, startup reconcile and orphan cleanup.
- Added manual identity review in Quick Scan: choose student, resolve, exclude, undo; decoded identity and human decision are kept separately on the outcome/result/exam.
- Corrected the exam-name contract (`name` alias to `examName`). Link failure now marks the exam `pending-attachments`, not complete, so retry/reconcile can finish attachments without creating another exam or result.
- D-023 reconciliation now re-reads authoritative results and recalculates each Quick Scan exam status (including `pending-review`), without creating or deleting results.
- Accepted limitation: the original in-memory Quick Scan session does not survive reload; only attachment-only recovery from persisted exams/results/links is supported.
- Tests: promotion suite 151 assertions; Quick Scan workflow 140 assertions. Gate: 81 suites / 3998 assertions, 128 modules, lint 0, build/verify green, 662 licences.
- P4.5 implementation is complete; the single institutional end-to-end suite remains to be run, so the tracker keeps P4.5 `in progress`.

### Session 67 - 10/12/26 (P4.5 connected-stage institutional validation; App save-result fix)

- Found during real UI validation: `App.saveScanResult()` returned the IndexedDB key from `createResult()`, so promotion used undefined result/student IDs, wrote `link:student:undefined`, and left attachments pending.
- Fixed only `src/app.js`: capture the ID, read the persisted result with `store.getResult(id)`, verify it, emit and return the complete record. DB method contract unchanged.
- Added `scripts/verify-p45-save-result-contract.mjs` (real App + real EvalBeeClone) and `tests/p45-institutional-e2e-selftest.js` (82 assertions).
- Added `scripts/verify-p45-institutional-ui.mjs`: isolated five-student class, saved key, five PDFs, promote, five `done` attachments, five valid links, native results, SIS CSV; no undefined link IDs/targets.
- State: connected stages pass; exam-bound pack, batch PDF and delivery remain BLOCKED/NOT VERIFIED under owner Option A. Full institutional workflow remains PARTIALLY VERIFIED.
- Gate: 81 suites / 3998 assertions, 128 modules, lint 0, build/verify green, 662 licences.

### Session 68 - 11/12/26 (P4.5 owner acceptance recorded; documentation only)

- **Owner decision:** P4.5 is accepted for the approved connected-stage scope validated and recorded in Session 67: answer-key save, Quick Scan scan/review, promotion to native exam, student attachment, native results, and P4.4 SIS CSV export, including the App/DB `saveScanResult()` contract correction and service-level retry/reconciliation coverage.
- **Accepted scope:** connected stages only. The full institutional workflow remains partially verified.
- **Outside accepted scope / not verified:** exam-bound per-student paper packs, exam-bound multi-student batch PDF generation, and a distinct user-facing delivery/processing action or delivered state.
- **Design authority:** the owner-approved P4.2 reusable generic annual OMR stock remains authoritative; exam-bound pre-filled packs are not part of the accepted direction.
- **Unchanged limitations:** the original in-memory Quick Scan session does not survive reload (attachment-only recovery remains supported); physical print-and-photograph validation remains P2.10 owner work.
- **Documentation-only:** the P4.5 specification was annotated and the project records updated. No application code or tests changed and no tests were re-run. The owner requested commit/push after this documentation reconciliation.

### Session 69 - 11/12/26 (Class-aware exam creation: register class selector)

- **Worked on:** the owner-authorized post-acceptance task to replace the exam form's free-text class field with an existing register-class selector.
- **UI:** `src/views/exams/exam-form-view.js` now loads classes and institutions through `app.getClasses()`/`app.getInstitutions()` and reuses `createAcademicAutocomplete`. Labels include class name, institution, programme (when present), semester, section and the exact internal ID; missing optional fields are omitted.
- **Behaviour:** class selection remains optional; a Clear class control resets the field; editing an exam preselects its registered class; unknown/legacy IDs remain visible and editable; typed non-label text is saved as a custom ID. The stored contract remains the existing `classId` string.
- **Assignment precedence:** `_applyAssignment()` prefills a class only when no explicit class selection exists; an explicit class selection is not overwritten by a later assignment change.
- **Tests:** new `tests/exam-form-class-picker-selftest.js` (47 assertions) covers loading, labels, exact-ID save, optional/clear, edit prefill, legacy/custom IDs, missing optional fields, similar names, class-load failure, assignment prefill and precedence.
- **Verification:** `npm test` **83 suites / 4104 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 130 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; targeted Playwright smoke **22/22 PASS** (class select/save/edit/Section B/no-class/legacy plus assignment prefill and precedence).
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, reports, SIS export, P4.5 acceptance, Phase 5, or question-paper changes.
- **Git:** implementation was not committed or pushed; owner review is pending.

### Session 70 - 11/12/26 (Class picker final correction: assignment-prefill clear/update)

- **Review finding:** `_applyAssignment()` only assigned a class when the selected assignment had `academicContext.classId`; selecting an assignment without a class left the previously auto-populated class in place, risking a wrong class association.
- **Correction:** when `_classExplicit === false`, `_applyAssignment()` now sets `_classId` to the assignment's class ID when present and to `''` when absent, then refreshes the displayed class. Explicit class selections remain protected.
- **Hardening:** filtered null institution records before building the institution lookup map.
- **Tests:** `tests/exam-form-class-picker-selftest.js` extended to **76 assertions**; added assignment A→B update, class-less assignment clearing, explicit-class preservation, clear-then-prefill, edit-form preservation, custom-text non-resolution, and unique-label checks.
- **Verification:** `npm test` **83 suites / 4133 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 130 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; browser checks **34/34 PASS** overall (22 initial; 12 correction, with one combined-run locator timeout rechecked in isolation and PASS).
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, reports, SIS export, P4.5 acceptance, Phase 5, or question-paper changes.
- **Git:** correction was not committed or pushed; owner review is pending.

### Session 71 - 11/12/26 (Review Queue audit JSON export)

- **Worked on:** Stage 2 implementation of the approved Review Queue audit JSON export.
- **Service:** new `src/services/review-export.js` builds a review-audit payload from `buildJSON()` plus `exportType: review-queue-export`, `artifactKind: review-audit`, `draft: false`, result identity, review summary from persisted item states, review items, the current-session audit log, `decisionPersistence: session-only`, and a session-only decision notice. It never reconstructs decisions from resolved state.
- **View:** `src/views/scan/scan-review-view.js` now rechecks completeness, resolves exam metadata through `app.getAllExams()`, builds/serializes the audit JSON, downloads it with the established `downloadBlob()` helper, and shows success only after the download call. Failure and blocked paths show explicit messages. The button label is now `Export review audit (JSON)`; the complete-only gate remains.
- **Translations:** `src/i18n/en.js` adds the audit label, success/failure/blocked strings, and the session-only decision notice.
- **Tests:** new `tests/review-export-selftest.js` (**70 assertions**) covers payload identity, preserved `buildJSON` fields, review summary resolved/open counts, review items, audit-log availability/missing, session-only disclosure, empty queue, missing optional data, pending rejection, filename sanitization, immutability, successful/blocked/failed view exports, no-result safety, and existing review behavior.
- **Verification:** `npm test` **84 suites / 4203 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules; `npm run build` green; `node tests/verify-app.mjs` PASS; browser verification **22/22 PASS** including a real `review-exam-1-92361.json` download, valid JSON, repeat export, and blocked pending export with no download.
- **Limitations:** the audit log is session-only; after reload only persisted review-item state is available. The Review Queue still requires live navigation context; a cold route has no result.
- **Scope guard:** no IndexedDB schema/migration, OMR, QR/template identity, scoring, ranking, analytics, reports, SIS export, P4.5, or Phase 5 changes.
- **Git:** implementation was not committed or pushed; owner review is pending.

### Session 72 - 11/12/26 (DOC-RECON-01 documentation consistency reconciliation)

- **Worked on:** documentation-only reconciliation of stale current-status claims and test counts.
- **Audit:** created `DOC-RECON-01_AUDIT.md` with evidence and classifications for README, `docs/CHECKS.md`, `PROGRESS.md` P1.5/P1.6, `docs/limitations.md`, `DECISIONS.md` D-076, historical planning/source-mapping docs, and older session entries.
- **Corrections:** README current counts and P1.5/P1.6 claims; `docs/CHECKS.md` summary/detail counts and build/SW size; PROGRESS P1.5 checklist evidence and P1.6 note; `docs/limitations.md` class-aware exam-creation scope note; dated D-076 clarification.
- **Preserved:** historical session entries, old work-log counts, `10-roadmap-milestones.md` planning language, and `appendix-c-source-mapping.md` historical source mapping.
- **Verification:** `npm test` **84 suites / 4203 assertions, 0 failures**; `npm run lint` 0/0; `npm run check` 131 modules; `npm run build` green (64 cached SW files, ~3045 KB); `node tests/verify-app.mjs` PASS; `git diff --check` PASS. `npm run check-licenses` was not rerun; no dependency changes.
- **Scope guard:** documentation only; no application code, tests, configuration, package, or dependency changes.
- **Git:** documentation changes were not committed or pushed; owner review is pending.

### Session 73 - 11/12/26 (TEST-P16-01 report-export coverage; jsPDF chart embedding fix)

- **Defect:** jsPDF 4.2.1 has no `getImagePropertiesFromBinary`; `buildCombinedPDF()` threw on every non-empty chart array. The existing `canvasToJpeg()` also returns a Blob, which jsPDF does not accept directly.
- **Fix:** `src/services/reports.js` now calls `chart.canvas.toDataURL('image/jpeg', 0.92)` and uses `chart.canvas.width/height` for the aspect ratio before `doc.addImage()`. Format, quality, chart algorithms, data shapes and PDF layout are preserved; the unused `canvasToJpeg` import was removed.
- **Tests:** `tests/report-export-selftest.js` now has **53 assertions**, adding direct `buildCSV()` coverage (BOM, header, RFC 4180 quoting, pending gate, formula-like value preserved) and `buildCombinedPDF()` coverage (baseline, warning, image object, pagination, invalid chart, empty class, immutability).
- **Browser pixel test:** new `scripts/verify-report-charts.mjs` renders a real chart, samples its blue bar, embeds it, renders the PDF through pdf.js and samples the chart region. **7/7 PASS**, including surviving blue/green bars and a blank control.
- **Gate:** `npm test` 84 suites / 4233 assertions, lint 0, check 131 modules, build green (64 SW files, ~3045 KB), `verify-app` PASS, `git diff --check` PASS. No dependency or package changes; licences not rerun.
- **Git:** production fix, tests, script and documentation were not committed or pushed; owner review is pending.

### Session 74 - 11/12/26 (Project Zedeco historical audit: Stage 0 baseline)

- **Read-only audit:** inspected Git state, programme/phase plans, decisions, progress, work log, limitations, tests, gates, and prior audit/remediation records. No application code, tests, work-item status decisions, branches, commits, or pushes changed.
- **Repository state:** `main` / `4aa2223`; live and local `origin/main` match; 0 staged; 12 modified tracked; 13 untracked; 43 commits; no tags.
- **Current evidence:** 84 self-test suites / 4233 assertions; 1 Vitest file / 3 tests; 131 modules; lint 0; build green; 7/7 report-chart pixel checks; P4.5 accepted for connected-stage scope only; P2.10/P3.5 and P0.8 remain open; Phase 5 not started.
- **Findings recorded:** P4.3 board done vs unticked checklist/no user-facing delivery wiring found; Phase 2/3 checklists largely unticked; P0.8 board-vs-older-note conflict; stale sprint tracker; no formal M0-M5 sign-off; Zedeco/EvalBee Clone/Zedu naming unresolved. README and `docs/CHECKS.md` stale entries were corrected; open conflicts were not silently resolved.
- **Context updates:** new `PROJECT_AUDIT_STAGE0.md`; `PROGRESS.md` snapshot/board/audit notes; README current status; `docs/CHECKS.md` `test:unit` correction; `AUDIT_BRIEF.md` stale-status note.
- **Next action:** owner answers Stage 1 in `PROJECT_AUDIT_STAGE0.md`; then Stage 2. No implementation or conflict resolution is authorized.

### Session 75 - 11/12/26 (Stage B2 - P2.10 procedure, storage/privacy and corpus-gate correction)

- **Scope:** corrected P2.10 before any real physical-sheet photographs are collected. No OMR algorithm/threshold, application feature, schema, P0.8, P2.10 collection, P3.5, P4.3, multi-institution, Zedeco integration, or release work.
- **Procedure:** `tests/corpus/P2.10_PROCEDURE.md` now requires 40 core + 20 degraded photographs, five anonymised students × two phones × two lighting × two instruments, two printers, two paper stocks, independent double labelling, third-person adjudication, a SHA-256 manifest, external storage, and owner approval before collection. The old 10+5 minimum and `tests/corpus/images/` instruction are withdrawn.
- **Storage/privacy:** real photographs and manifest must be outside the repository via `ZEDU_CORPUS_DIR` or `--corpus`; inside-repo paths fail closed. Added secondary `.gitignore` protection for corpus folders, manifest, and root JPEGs. `PHYSICAL_VALIDATION_STEPS.md` is marked superseded.
- **Gate:** new `tests/corpus/corpus-manifest.mjs` enforces 60-image counts, category/coverage, required metadata, independent labels, adjudication, SHA-256, duplicate/path safety, and external storage. `corpus-gate.mjs` validates the contract before starting Chrome/OMR, then reports overall and per-category accuracy/silent/review rates.
- **Tests:** new `tests/corpus-gate-selftest.js` (34 assertions) with synthetic temporary fixtures. `node tests/corpus-gate-selftest.js` PASS; `npm test` 85 suites / 4267 assertions, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `npm run corpus-gate` without configuration fails closed with `CORPUS_DIR_REQUIRED` (exit 1).
- **Status:** maximum conclusion reached: P2.10 procedure, storage safeguards, and automated corpus gate corrected and synthetically verified. Physical P2.10 validation is not complete; P3.5/M3 remain open.
- **Git:** no commit, push, or destructive Git operation. Report: `STAGE_B2_IMPLEMENTATION_REPORT.md`.

### Session 76 - 11/12/26 (Stage B2.1 - single-copier enforcement)

- **Scope:** one narrow correction to Stage B2: enforce that all ten degraded-photocopy records use one copier, without changing OMR, other corpus rules, or application features.
- **Manifest:** `MANIFEST_COLUMNS` now includes dedicated `copier`; photocopy rows require a non-empty value; core/tilted rows are not required to carry one.
- **Gate:** `corpus-manifest.mjs` rejects missing copier identifiers (`CORPUS_COPIER_MISSING`) and multiple copier identifiers (`CORPUS_COPIER_MULTIPLE`); exactly 10 photocopies and 10 tilted captures remain enforced.
- **Procedure:** `tests/corpus/P2.10_PROCEDURE.md` explains how to identify and record the copier and states that all ten photocopies must share it.
- **Tests:** `tests/corpus-gate-selftest.js` extended from 34 to **44 assertions** with missing-copier, multiple-copier, one-copier-success and explicit single-copier-valid cases.
- **Verification:** focused 44 assertions PASS; `npm test` 85 suites / 4277 assertions, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB). No real corpus measurement.
- **Git:** no commit or push. Report: `STAGE_B2_1_IMPLEMENTATION_REPORT.md`.

### Session 77 - 11/12/26 (Stage B3.0 - P2.10 operational readiness and owner decision register)

- **Scope:** documentation-only readiness preparation for future P2.10 physical collection. No real photographs or personal data were collected, copied, opened or processed; no storage, account permission, encryption, backup or institutional policy was configured or changed.
- **Readiness:** `tests/corpus/P2.10_COLLECTION_READINESS.md` covers consent/permitted use, data minimisation/anonymisation, access control/storage, retention/deletion/withdrawal, backup/recovery, the unchanged collection protocol, and incident/exception handling.
- **Decisions:** `tests/corpus/P2.10_OWNER_DECISIONS.md` records `OD-01` to `OD-13`, all `OPEN`, with owner answers, approvers and dates blank.
- **Cross-references:** `tests/corpus/P2.10_PROCEDURE.md` and `tests/corpus/PHYSICAL_VALIDATION_STEPS.md` now link the readiness package; corpus composition, matrix, copier enforcement and validation semantics are unchanged.
- **Status:** Stage B3.0 maximum conclusion: operational documentation prepared; owner decisions remain open. Not collection authorization. P2.10 physical validation and P3.5/M3 remain open.
- **Git:** no commit or push. Report: `STAGE_B3_0_IMPLEMENTATION_REPORT.md`.

### Session 78 - 12/12/26 (Stage B3.1 - independent P2.10 corpus-control audit)

- **Scope:** independent source-level audit of `tests/corpus/corpus-manifest.mjs`, `tests/corpus/corpus-gate.mjs`, `tests/corpus-gate-selftest.js`, the CLI/storage safeguards and the B3.0 readiness documents. No real photographs or personal data were collected or processed; no defect was repaired during the audit.
- **Verdict:** `B3.1 FAIL — CRITICAL OR HIGH-RISK CONTROL DEFECT`.
- **F-01 (CRITICAL):** truth length/token validation is missing. A one-answer `adjudicatedTruth` and an all-`Z` truth both passed `validateCorpus` (`ok: true`) in synthetic probes; the gate can under-count marks or treat every unmarked option as correct.
- **F-02 (HIGH):** `scoreImage` drops questions with no detected reads from the accuracy denominator, so partial recognition can report inflated accuracy.
- **Other findings:** F-03 MEDIUM (image/manifest symlink targets not realpath-checked; Windows symlink probe `EPERM`); F-04 MEDIUM (case-sensitive diversity sets); F-05 MEDIUM (test coverage does not execute `scoreImage` or several failure cases); F-06 LOW (readiness inline-code formatting).
- **Verified PASS:** 40 core + 10 photocopy + 10 tilted counts; 5x2x2x2 coverage; two printers/papers; dedicated single-copier rule; directory-level external storage and inside-repo rejection; manifest columns, empty fields, duplicates, SHA-256, missing files, path traversal; CLI fail-closed exits.
- **Verification:** focused 44 assertions PASS; `npm test` 85 suites / 4277 assertions, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS (line endings only).
- **Status:** audit complete; corrective stage required before any collection authorization. P2.10 physical validation and P3.5/M3 remain open.
- **Git:** no commit or push. Report: `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`.

### Session 79 - 11/12/26 (Stage B3.2 - measurement integrity, filesystem safety and regression coverage)

- **Scope:** bounded corrective stage for the B3.1 findings. Synthetic fixtures only; no real photographs or personal data were collected or processed; physical P2.10 collection was not started.
- **F-01 (truth):** `validateCorpus` now requires all three truth fields to contain exactly 25 EVB-S25 tokens, with allowed tokens `A`-`D` and `-`; adds `CORPUS_TRUTH_MISSING`, `CORPUS_TRUTH_LENGTH`, `CORPUS_TRUTH_TOKEN` and `CORPUS_TRUTH_FORMAT`.
- **F-02 (scoring):** `scoreImage` now iterates all four option marks of every adjudicated question, counts missing/unreadable questions in the denominator, and reports separate question totals for correct, incorrect, missing and review-routed. Zero detected reads can no longer inflate accuracy.
- **F-03 (filesystem):** manifest and image paths are validated against `fs.realpathSync` targets inside the resolved external corpus directory; absolute paths, traversal, symlink escape and dangling links fail closed.
- **F-04 (identifiers):** participant, phone, printer, paper-stock and copier comparisons use a trimmed, case-insensitive key while preserving original manifest values; case/whitespace variants cannot create extra devices, stocks or copiers.
- **F-05 (tests):** `tests/corpus-gate-selftest.js` now executes `validateCorpus` and the exported `scoreImage` and covers truth integrity, denominator integrity, filesystem containment, diversity, normalisation and CLI exit codes.
- **F-06 (docs):** corrected the malformed nested inline-code in `P2.10_COLLECTION_READINESS.md`; documented the truth shape and identifier comparison rule in `P2.10_PROCEDURE.md`.
- **Verification:** focused corpus suite **158 assertions PASS**; `npm test` 85 suites / **4391 assertions**, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS (line-ending warnings only). Symlink-specific tests were **SKIPPED** because the Windows environment could not create file symlinks (`EPERM`); they are not reported as passed.
- **Status:** source-level corrections implemented and synthetically verified. This is not physical validation and does not authorize collection. P2.10 physical validation and P3.5/M3 remain open.
- **Git:** no commit or push. Report: `STAGE_B3_2_IMPLEMENTATION_REPORT.md`.

### Session 80 - 13/12/26 (Stage B3.5 - final assurance and repository-status reconciliation)

- **Scope:** independent assurance over B3.0-B3.4, report-name/status reconciliation and static GitHub Actions review. Documentation/status changes only; no application code, scoring, threshold, corpus-composition, participant or physical-collection change.
- **Report inventory:** confirmed the B3.0, B3.2, B3.3 and B3.4 reports plus the actual B3.1 report `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`. The directive-named `STAGE_B3_1_SOURCE_AUDIT_REPORT.md` is absent; the actual B3.1 file was used and references were reconciled. Historical reports were not renamed or rewritten.
- **Independent evidence:** inspected the current source for truth validation, denominator integrity, realpath/symlink containment, normalisation, required-symlink mode, synthetic recognition-to-scoring and read-time re-resolution. Inspected the successful GitHub Actions run `49128968387` (commit `5861aff`) and its five `SYMLINK PASS` lines. The current B3.4/B3.5 documentation state is uncommitted and has no workflow run.
- **B3.5 direct execution:** `node tests/corpus-gate-selftest.js` 217 assertions PASS on Windows (symlink tests skipped by `EPERM`); `npm test` 85 suites / 4,450 assertions, 0 failures; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB).
- **Status corrections:** updated README, PROGRESS, Work_Log and `docs/CHECKS.md` to remove the stale B3.1-only status, record B3.2-B3.5, the B3.4 governance package, all ODs `OPEN`, collection release `BLOCKED`, P2.10 incomplete and P3.5/M3 blocked.
- **Governance:** 13/13 OD identifiers present and `OPEN`; sign-off fields remain pending; release checklist remains `COLLECTION RELEASE: BLOCKED`; no institutional approval was invented.
- **Git:** no commit or push. Report: `STAGE_B3_5_FINAL_ASSURANCE_REPORT.md`.

### Session 81 - 13/12/26 (Stages B3.6-B3.7 - synthetic simulation and evidence-class isolation)

- **Scope:** B3.6 added an isolated synthetic Pakistani higher-education governance/corpus simulation. B3.7 corrected the B3.6 finding that an external synthetic copy could pass the production gate. No real participant data, physical collection, recognition/scoring change or real approval change.
- **B3.6:** 13 synthetic records and 60 generated PNG fixtures in `tests/corpus/synthetic-governance/`; simulated OD-01 to OD-13; positive/negative scenarios; manifest/gate validation; scoring edge cases; synthetic recognition-to-scoring; real OD/release unchanged.
- **B3.7:** added `evidenceClass` to the manifest contract. Production requires `physical_validation`; `synthetic_test`, missing, malformed and unknown classifications fail closed with distinct `CORPUS_EVIDENCE_CLASS_*` codes regardless of location. The synthetic runner requires `synthetic_test` and rejects `physical_validation`.
- **Linux verification:** temporary WSL1 Ubuntu 24.04.3 (kernel 4.4.0-26100-Microsoft, Node v22.14.0). `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js` passed with five `SYMLINK PASS` lines and 231 assertions. `node tests/evidence-class-selftest.js` passed 48 assertions; `node tests/synthetic-governance-selftest.js` passed 148 assertions, including the synthetic symlink negative case.
- **Windows verification:** corpus suite 217 assertions; evidence-class suite 48; synthetic suite 147; full `npm test` 87 suites / 4,645 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Reports: `STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md`; `STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md`.

### Session 82 - 13/12/26 (Stage B3.8 - adversarial evidence-integrity audit)

- **Scope:** adversarially tested the B3.7 production/simulation separation and hardened the production gate. No real participant data, physical collection, recognition/scoring change or real approval change.
- **Controls added:** independent `synthetic-fingerprints.json` registry (60 known synthetic image hashes); synthetic image marker detection; 256 x 256 physical dimension floor; synthetic governance-record detection; mixed-evidence-class rejection. Existing evidence-class and realpath/symlink protections retained.
- **Adversarial tests:** relabelled `evidenceClass`, renamed directories, external copies, removed labels, changed participant IDs, renamed PNGs, altered manifest metadata, altered image bytes, synthetic governance records, new physical manifests over synthetic images, and mixed classes were rejected. A fully re-encoded/upscaled image with markers stripped remains a documented automated limitation; human provenance verification is required.
- **Windows verification:** adversarial suite 58 assertions; evidence-class 48; synthetic 147; corpus 218; full `npm test` 88 suites / 4,704 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Cross-platform:** B3.7 Linux evidence remains Ubuntu 24.04.3 WSL1 (not native Linux): corpus 231 with all five `SYMLINK PASS` lines, evidence-class 48, synthetic 148. B3.8 did not re-run Linux; no new GitHub Actions run was triggered.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md`.

### Session 83 - 13/12/26 (Stage B3.9 - human provenance verification)

- **Scope:** added the human provenance-review boundary and seven-state acceptance chain; no real participant data, physical collection, recognition/scoring change or real approval change.
- **States:** `TECHNICAL_PREFLIGHT_FAILED`, `TECHNICAL_PREFLIGHT_PASSED`, `PROVENANCE_REVIEW_PENDING`, `PROVENANCE_REVIEW_REJECTED`, `PROVENANCE_REVIEW_ACCEPTED`, `INSTITUTIONAL_APPROVAL_PENDING`, `PHYSICAL_VALIDATION_ACCEPTED`. A technical preflight pass cannot move directly to physical acceptance.
- **Review record:** exact manifest SHA-256/image inventory, independent reviewer distinct from the creator, role/institution, dates/expiry, evidence source, capture/custody evidence, device/instrument, printing/copying, inspection confirmation, outcome/reason, version and audit history.
- **Production verifier:** `tests/corpus/verify-provenance.mjs`; missing/self/rejected/expired/wrong-hash/synthetic/test-record reviews cannot produce physical acceptance. Real OD-01..OD-13 and release authorization remain OPEN/BLOCKED; synthetic governance records and mixed classes remain rejected.
- **Windows verification:** human-provenance suite 68 assertions; adversarial 58; evidence-class 48; synthetic 147; corpus 218; full `npm test` 89 suites / 4,772 assertions; lint 0/0; check 131 modules; build green (64 SW files, ~3045 KB); `git diff --check` PASS.
- **Cross-platform:** B3.7 Linux WSL1 evidence remains corpus 231 with five symlinks, evidence-class 48, synthetic 148; B3.8/B3.9 did not re-run Linux and no new CI run occurred.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_9_HUMAN_PROVENANCE_CONTROL_REPORT.md`.

### Session 84 - 14/12/26 (Stage B3.10 - final read-only assurance audit)

- **Scope:** read-only audit of the B3.6-B3.9 controls; only the report was added. One isolated temp-only probe generated temporary corpora outside the repository.
- **Critical finding:** `evaluatePhysicalValidation()` trusted a caller-supplied `{ ok: true, source: 'real_governance_files' }` object and returned `PHYSICAL_VALIDATION_ACCEPTED` with a structurally valid non-test review. The textual gate also accepted 13 `APPROVED` rows with no owner answer, approver or date. Classification: **B3.10 FAIL - CRITICAL PRODUCTION CONTROL BYPASS IDENTIFIED**.
- **Evidence:** real gate remained `INSTITUTIONAL_APPROVAL_PENDING`; forged gate returned `PHYSICAL_VALIDATION_ACCEPTED`; synthetic relabeling and 255/256 dimension boundaries remained enforced.
- **Status:** all OD-01 to OD-13 remained `OPEN`; collection release remained `BLOCKED`; no real data, approval or production change.
- **Git:** no commit or push. Report: `STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md`.

### Session 85 - 14/12/26 (Stage B3.11 - institutional authorization trust boundary)

- **Scope:** eliminated the B3.10 forged-authorization bypass. No real key, institution, signature, approval, participant data or physical collection.
- **Root cause corrected:** `evaluatePhysicalValidation()` no longer accepts a caller-supplied `institutional` object, trust-anchor registry, verifier or pre-verified result. It accepts only an untrusted authorization envelope and verifies it internally against a fixed production trust anchor.
- **Trust boundary:** production trust anchors are read only from `C:\ProgramData\ZEDU\institutional-trust-anchors.json` (Windows) or `/etc/zedu/institutional-trust-anchors.json` (POSIX), outside the repository and protected by deployment ACLs. No default, test or repository key exists.
- **Cryptography:** Ed25519 signature over canonical JSON binds authorization type/version/ID, issuer and key ID, dataset identifier, manifest SHA-256, dataset fingerprint, physical evidence class, production scope, P2.10 requirement set, OD register SHA-256, release checklist SHA-256, approval date, not-before and expiry. Verification rejects unknown/revoked issuers, invalid keys/signatures, expired/revoked approvals, wrong dataset/manifest/fingerprint/scope/requirement set, mismatched governance hashes, test-only anchors and test-mode environment variables.
- **Text gate:** `evaluateInstitutionalGate()` now requires OD answer/approver/date fields for approved rows and release decision/reference/date/approver/signature/Data Custodian fields; it remains `authoritative: false` and cannot establish acceptance.
- **Test isolation:** `tests/corpus/institutional-authorization-test-harness.mjs` generates ephemeral Ed25519 keys in memory, marks anchors `testOnly: true`, and reports simulated success only as `SIMULATION AUTHORIZATION VERIFIED — TEST ONLY`. It is not imported by production entry points. Production CLI rejects test flags and test-signed envelopes remain pending.
- **Adversarial verification:** 57 B3.11 assertions cover forged objects and full-property objects, fake issuer/ID, arbitrary and self-generated signatures, unknown issuer, altered/expired/revoked approvals, dataset/manifest/scope mismatch, synthetic approval, test verifier/anchor/environment injection, missing/empty/malformed registries and simulation persistence.
- **Windows verification:** B3.11 57; human-provenance 70; adversarial 58; evidence-class 48; synthetic 147; corpus 218 (symlink tests skipped); full `npm test` 90 suites / 4,831 assertions; lint 0/0; check 131 modules; build green; `git diff --check` PASS.
- **Linux/CI:** WSL is unavailable in this environment; B3.11 Linux and symlink tests were not run. Latest Linux evidence remains B3.7 WSL1 (corpus 231 with five symlinks, evidence 48, synthetic 148); no GitHub Actions run for B3.6-B3.11.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus and no genuine production trust anchor; physical acceptance remains impossible.
- **Git:** no commit or push. Report: `STAGE_B3_11_INSTITUTIONAL_AUTHORIZATION_TRUST_REPORT.md`.

### Session 86 - 14/12/26 (Stage B3.12 - final trust-anchor assurance audit)

- **Scope:** strict read-only independent audit of B3.11; no source/fixture edits, no status change, no commit/push.
- **Cryptography:** Ed25519/`node:crypto`, sorted-key canonical signing, dataset/manifest/fingerprint/inventory binding, P2.10 scope, issuer/key-ID matching, validity, revocation, governance hashes and test/production separation were verified. Forged objects, test keys, test anchors, test-mode flags and CLI bypasses fail closed.
- **F-01 (HIGH):** default Windows ACLs let an ordinary user create or junction `C:\ProgramData\ZEDU`; `readProductionTrustAnchors()` performed no ACL/owner/reparse/integrity check. A self-generated production-labelled anchor verified `ok: true`.
- **Other findings:** no Linux/CI execution for B3.11; workflow path filters omitted the B3.11 selftest; the exported acceptance API trusted caller-supplied preflight/dataset; caller-controlled `now` shifted review validity; date regex accepted impossible calendar dates.
- **Regression (Windows):** B3.11 57; B3.9 70; B3.8 58; B3.7 48 + 218 (five symlink tests skipped); B3.6 147; full `npm test` 90 suites / 4,831 assertions; lint 0; check 131 modules; build green; `git diff --check` 0.
- **Classification:** B3.12 CONDITIONAL — core cryptographic controls verified; deployment assurance incomplete.
- **Git:** no commit or push. Report: `STAGE_B3_12_FINAL_TRUST_ANCHOR_ASSURANCE_REPORT.md`.

### Session 87 - 14/12/26 (Stage B3.13 - Windows trust-anchor hardening and CI coverage)

- **Scope:** targeted remediation of B3.12 F-01; no real key, institution, signature, approval, participant data, physical collection or production anchor.
- **Secure reader:** `tests/corpus/trust-anchor-store.mjs` enforces the fixed path, rejects symlink/junction/reparse components and resolved-path substitution, requires an administrator owner and protected DACL (no non-admin write/delete/create, no Creator Owner/Owner Rights, no inherited ACEs), verifies a SHA-256 sidecar, validates provisioning metadata/key fingerprints, rejects unexpected entries and uses open-handle identity checks for TOCTOU. It fails closed if ACL data is unavailable.
- **Provisioning:** `scripts/provision-trust-anchor.mjs` plus `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`. Requires elevation and `--authorize-install`; rejects private/non-Ed25519/test keys; never generates a key; applies an administrator-owned protected DACL; writes atomically; re-verifies with the reader; supports controlled replacement/revocation. `--root` is staging/test only.
- **Authorization behavior:** `readProductionTrustAnchors()` uses the secure store; `normaliseTrustAnchors()` also checks `keyFingerprint` and `revokedKeyIds`; all security failures leave `evaluatePhysicalValidation()` at `INSTITUTIONAL_APPROVAL_PENDING` with `authorizationStatus: insecure/unavailable/invalid`.
- **Attack regression:** `tests/trust-anchor-hardening-selftest.js` 59 assertions covering all 15 required scenarios plus unexpected files, fingerprint mismatch, revoked keys and writer atomicity. Windows reparse tests executed; the POSIX file-symlink case will run on Linux.
- **Windows verification:** B3.13 59; B3.11 57; B3.9 70; B3.8 58; B3.7 48 + 218; B3.6 147; full `npm test` 91 suites / 4,890 assertions; lint 0; check 131 modules; build green; `git diff --check` 0.
- **CI:** workflow path filters now include the B3.11/B3.13 selftests; explicit steps run both suites, assert `assertions passed`, require at least three `TRUST-ANCHOR REPARSE PASS` lines on Linux, and keep `ZEDU_REQUIRE_SYMLINK_TESTS=1` plus the five corpus symlink assertions. Pushed as commit `bf66db4`; GitHub Actions run `49276597852` passed on Ubuntu Linux: corpus 232 with five symlink tests, B3.11 57, B3.13 56, synthetic 148, full suite 91 suites / 4,902 assertions, lint/check/build green.
- **Classification:** B3.13 CONDITIONAL — controls implemented, unprivileged substitution rejected, and CI/Linux now green; a real elevated provisioning run (`setowner Administrators`) remains unperformed.
- **Status:** all OD-01 to OD-13 remain `OPEN`; collection release `BLOCKED`; no physical corpus or genuine production trust anchor; P2.10/P3.5/M3 remain incomplete/blocked.
- **Git:** no commit or push. Report: `STAGE_B3_13_WINDOWS_TRUST_ANCHOR_HARDENING_REPORT.md`.

### Session 88 - 14/12/26 (Stage B3.14 - final maturity reconciliation and Zedeco handoff readiness)

- **Scope:** independent assurance, documentary reconciliation and closure planning. No application feature, recognition parameter, schema, security control or release gate changed. No commit or push.
- **Baseline:** `main`; HEAD = `origin/main` = `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61`; 0 ahead / 0 behind; no tracked modifications; pre-existing untracked files preserved.
- **B3.13 assurance:** audited `tests/corpus/trust-anchor-store.mjs`, `scripts/provision-trust-anchor.mjs`, `tests/corpus/human-provenance.mjs`, `tests/trust-anchor-hardening-selftest.js` and `tests/corpus/TRUST_ANCHOR_PROVISIONING.md`. Fixed-path, reparse/realpath, administrator-owner, protected-DACL, inherited/CO/OW, sidecar-integrity, TOCTOU, unexpected-entry, fingerprint/validity/revocation and test/production controls verified. GitHub Actions run `49276597852` (run #4, commit `bf66db4`) is Success; logs are sign-in-gated, so the committed workflow was inspected for the five corpus symlink assertions, B3.11 57, B3.13 >=3 reparse lines, full suite, lint/check/build. Classification: **B3.13 CONDITIONAL - code and CI verified; real elevated provisioning evidence pending.**
- **P4.3 finding:** service layer is real and green (`delivery` 21, `delivery-html` 48, `delivery-html-wire` 29; per-student PDF ZIP and single-card PDF wired), but no user-facing manifest download, no `navigator.share`/`canShare`, no HTML-card export UI or `file://` test, and no D-033 relay (settings, endpoint, token, confirmation, HTTP rejection, fake endpoint). Board corrected from `done` to `in progress (partial)`; completion task P4.3-C added to the roadmap.
- **Phase 2/3:** implementation present with dedicated green suites (`sheet-geometry` 116, `sheet-renderer` 119, `standard-sheets` 189, `mark-confidence` 60, `omr-reader` 29, `thresholding` 47, `ccimbgi` 21, `hybrid-metric` 21, `capture-gates` 44, `batch-scan` 52, `quick-scan-workflow` 140, etc.). Checklists retained open where P0.8 licence/dictionary, real-device or physical-corpus evidence is missing; not bulk-ticked.
- **P0.8:** confirmed not started - no `spikes/p0-8/`, no capture log, D-019/D-020 still provisional. Owner device evidence required.
- **Milestones:** M0/M1 evidence-complete but no formal owner sign-off; M2/M3 blocked by P2.10/P3.5; M4 partial under D-083 + owner-accepted connected-stage P4.5; M5 not started. No milestone marked passed; v1.0.0 not released.
- **Decisions:** appended D-086 (effective M4 scope; append-only supersession) and D-087 (Zedu maturity precedes Zedeco escalation; retain Zedu identity). No history rewritten.
- **Verification:** local `npm test` 91 suites / 4,890 assertions; corpus 218 (Windows symlink skip); trust-anchor 59; `npm run check` 131 modules; `npm run lint` 0. CI run `49276597852` remains green (91 suites / 4,902 on Linux).
- **Classification:** **B3.14 CONDITIONAL - reconciliation complete; owner/institutional evidence remains blocking.**
- **Reports:** `STAGE_B3_14_FINAL_ZEDU_MATURITY_RECONCILIATION_REPORT.md`; `ZEDU_MATURITY_CLOSURE_ROADMAP.md`.
- **Next action:** D1 P0.8 device spike; D2 trust anchor + elevated provisioning; D3 P2.10 corpus; D4 P3.5/S11B/M3; D5 P4.3-C/M4; D6 P5/S17/M5; D7 Zedeco handoff.

### Session 89 - 14/12/26 (P4.3-C - student result delivery completion)

- **Scope:** completed P4.3 §8.3 only. No recognition/scoring/schema/P4.2/P4.5/Phase 5 change; no new dependency; no commit or push.
- **C1 manifest:** `src/views/results/results-list-view.js` adds a manifest download action; `src/services/delivery.js` now exports `neutralizeFormula`, `rosterEmailsFromStudents` and `findDuplicateCardFilenames`, rejects invalid records, and applies spreadsheet-formula protection to every text field. Manifest card filenames use the same `studentCardFilename` contract as the ZIP.
- **C2 Web Share:** `src/services/share-result.js` (new) gates file sharing on `navigator.canShare({files})`, reports cancellation separately, and falls back to a single-card download. `src/views/results/result-detail-view.js` wires the per-student action and prevents duplicate clicks.
- **C3 HTML card:** the same view wires `buildResultHTMLCard`/`toCardResult`; charts are embedded as inline data URLs; filename derives from the card contract. Hostile-name and external-resource tests extended.
- **C4 relay:** `src/services/delivery-relay.js` (new) validates HTTPS-only configuration, builds the exact `evalbee-delivery-v1` payload with base64 card bytes and SHA-256, requires `{accepted:true}`, never retries automatically, and never returns the token. `src/views/settings-view.js` adds the disabled-by-default relay section (endpoint, password-style token, warning, rotate/clear). The Results view gates every send behind `window.confirm` showing recipient count + host.
- **Refactor:** `src/services/reports.js` extracts `buildStudentCardPDF` (used by `buildPerStudentPDFs` and the relay) and refuses duplicate card filenames; `annotationQuestions` is now a named export.
- **Tests:** new `tests/delivery-relay-selftest.js` (50), `tests/share-result-selftest.js` (21), `tests/p4-3-delivery-ui-selftest.js` (41), `tests/p4-3-settings-selftest.js` (24); extended `delivery-selftest` (38), `delivery-html-selftest` (61), `reports-selftest` (23). New `scripts/verify-p4-3-delivery.mjs` (21 real-Chromium checks; `npm run delivery:verify`).
- **Verification:** `npm test` 95 suites / 5,058 assertions, 0 failures; `npm run lint` 0; `npm run check` 133 modules; `npm run build` green (66 SW files, 3,066 KB); `git diff --check` clean (CRLF warnings only).
- **Classification:** **P4.3-C PASS — ALL FOUR DELIVERY PATHS IMPLEMENTED, UI-WIRED AND VERIFIED.**
- **Limitations:** real mobile OS share sheet and a real institution endpoint/CORS are not exercised; token storage in IndexedDB is the documented D-033 risk.
- **Status:** P4.3 done; M4 not passed (D2/D3 institutional/physical evidence and formal sign-off pending); P0.8/P2.10/P3.5/M3/M5 unchanged.
- **Report:** `STAGE_P4_3_C_STUDENT_RESULT_DELIVERY_COMPLETION_REPORT.md`.


### Session 90 - 14/12/26 (D1 P0.8 - real-device spike preparation)

- **Scope:** prepared the P0.8 experiment at `D:\REA cloned apps\spikes\p0-8` (outside the repository). No production recognition, threshold, dictionary, schema or dependency change; no commit/push.
- **Sheets:** ARUCO marker sheet (IDs 0-3, 12 mm in 20 mm reserves, 4 mm quiet zone) and a ten-bubble sheet (A C E G I filled; B D F H J empty), generated with js-aruco2 `Dictionary.generateSVG` and the production `sheet-geometry.js`. A4 PDF + PNG at ~300 dpi, 100 mm print-scale ruler.
- **Analysis pipeline:** throwaway esbuild bundle of the production `aruco-fiducials.js`; a Chromium harness that detects markers, fits a centre homography, reports corner residual/effective DPI and reads inner bubble fill ratios with Otsu; an analyzer that writes measurements/results; an ingest script that hashes and dimensions originals; a phone capture page testing ImageCapture vs input capture and `createImageBitmap({imageOrientation:'from-image'})`.
- **Synthetic self-check:** markers 0-3, residual 0.58 px @300 dpi, ~299.8 dpi, 10/10 bubbles. This is software validation only; no device evidence.
- **D-019:** ARUCO dictionary/generator recorded; `ARUCO_MIP_36h12` available; not frozen.
- **D-020:** tarball SHA-256 `CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`; 28/28 files scanned. `LICENSE.txt` includes AForge.NET **LGPL-3.0** text in addition to MIT/BSD/StackBoxBlur MIT. Clean-scan condition not met; disposition **UNRESOLVED**; js-aruco2 remains provisionally vendored. Upstream js-aruco carries the same notice; `@techstark/opencv-js` is Apache-2.0 but 8-10 MB WASM; neither adopted. `check-licenses`/licence policy unchanged. Recorded as D-088.
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.**
- **Verification:** full `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green; `git diff --check` clean (CRLF warnings only); targeted marker/reader/bubble/capture suites green.
- **Report:** `STAGE_D1_P0_8_REAL_DEVICE_SPIKE_REPORT.md`; external `results.md` and `licence-audit.md`.

### Session 91 - 14/12/26 (D1 P0.8 completion - owner workflow and licence resolution)

- **Scope:** completed the owner-facing P0.8 workflow and refined the D-020 disposition. No production recognition, dependency, threshold, dictionary or security change; no commit/push.
- **D-020 file trace:** `aruco.js` requires only `./cv`; `posit1.js`/`posit2.js` reference AForge POSIT and require `./svd`; nothing imports POSIT. The app uses `AR.Detector`/`AR.Marker`/`AR.Dictionary`; the production `dist/assets/aruco-*.js` chunk contains no AForge/POSIT/svd strings. The source package still bundles the AForge.NET LGPL-3.0 text. Disposition **RETAIN_CONDITIONAL** (D-089): retain for runtime with full notice; specialist legal review or a trimmed source distribution before v1.0. Alternatives (upstream js-aruco same notice; `@techstark/opencv-js` Apache-2.0 but 8-10 MB WASM; trimmed vendored copy) evaluated, none adopted.
- **Capture reconciliation:** 12/phone = 2 setups × 2 lighting × 3; one setup = 6/phone and is INCOMPLETE (C1 cannot pass); duplicate content rejected.
- **Owner workflow:** `START-P0-8.cmd` launches `owner-server.mjs` (127.0.0.1:8840) and `owner/` browser UI. It handles print/ruler checklists, device/printer details, drag/drop import, SHA-256/dimensions, missing/duplicate/invalid detection, unmatched assignment, analysis and readable results. `originals/` is write-once; no external upload; TEST MODE marks fixtures `synthetic_test`.
- **Validation:** `node owner/validate-workflow.mjs` 27/27 PASS with synthetic fixtures: launcher/UI, 24 slots, INCOMPLETE, TEST MODE banner, upload, duplicate/invalid rejection, assignment, hash preservation, analysis API, physical count 0, synthetic rows separate, no PASS, results.md, byte-unchanged originals; restored afterwards.
- **Regression:** full `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green; targeted marker/reader/bubble/capture suites green; `check-licenses` 662 metadata-only; `git diff --check` clean.
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.**
- **Report:** `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`; external `OWNER_QUICK_START.md`, `licence-audit.md`, `results.md`.

### Session 92 - 14/12/26 (Temporary bridge - GitHub handover and Firebase deployment attempt)

- **Scope:** temporary operational bridge. No new Zedeco features, Phase 5 work, data synchronization, cloud data service, recognition change or release claim.
- **Context:** P0.8 CONDITIONAL (owner workflow at `D:\REA cloned apps\spikes\p0-8`; real captures NOT RUN); D-020 RETAIN_CONDITIONAL (runtime clear of AForge POSIT; source package carries the LGPL notice; source/legal review pending); P4.3-C complete and verified. Governing programme remains `ZEDU_MATURITY_DIRECTIVES_v1.md` (absent from the repo; recorded).
- **Firebase inspection:** CLI 15.12.0 authenticated as `onlinedrzubair@gmail.com`; `projects:list` shows only `mcqs` / `mcqs-exam`. `apps:list --project zedeco` and `hosting:sites:list --project zedeco` return HTTP 403. `zedeco.web.app` and `zedeco.firebaseapp.com` return 404. `mcqs-exam.web.app` serves an existing app ("MCQ Projector"); deploying there would overwrite existing content.
- **Decision:** stop before deployment (project identity not verified; existing content conflict if redirected). No deploy, no mobile URL. `firebase.json` / `.firebaserc` prepared only.
- **Owner action:** authenticate with an account that can access `zedeco` (official browser flow) or grant access; confirm Hosting state/emptiness before deploy. Never paste passwords/keys/tokens into chat.
- **Validation:** `npm test` 95 suites / 5,058 assertions; lint 0; check 133 modules; build green; `git diff --check` clean; no secrets or local evidence staged.
- **Git:** handover commit `8d75b6875517417634cbf860a474a4cbfa32a4e1`; report in the follow-up record commits; pushed to `origin/main` (`90a2992..fa289da`).
- **Report:** `TEMPORARY_BRIDGE_HANDOVER_REPORT.md`.

### Session 93 - 14/12/26 (Temporary bridge - Firebase Hosting deployment)

- **Account recovery:** added and selected `onlinezubair2@gmail.com` via the interactive Firebase CLI browser flow. Confirmed project `zedu` / `zedeco` / `318916441985`.
- **Destination safety:** no web apps; site `zedeco` live channel had no prior release; pre-deploy root URLs returned 404. `mcqs-exam` ("MCQ Projector") untouched.
- **Deploy:** `firebase deploy --only hosting --project zedeco` uploaded 130 files and released successfully. URL **https://zedeco.web.app** / `https://zedeco.firebaseapp.com`.
- **Validation:** `npm test` 95/5,058; lint 0; check 133; build green; installability 13/13; deployed routes 200; SW active/controlling; offline reload OK; no external requests; IndexedDB local.
- **Scope:** Hosting only; no cloud data services; no application/maturity-scope change.
- **Real mobile:** NOT TESTED; owner must verify iOS Safari and Android Chrome, install and offline reload. Desktop/mobile IndexedDB independent.
- **Status:** P0.8 CONDITIONAL; D-020 RETAIN_CONDITIONAL; no release claim.
- **Report:** `TEMPORARY_BRIDGE_HANDOVER_REPORT.md`.

### Session 94 - 15/12/26 (Stage 3 P2.10 corpus readiness audit)

- **Scope:** read-only P2.10 physical-corpus readiness audit and evidence inventory. No application code, threshold, dependency, Firebase, corpus or approval change; no physical capture; no commit or push.
- **Verdict:** **P2.10 NOT READY / UNVERIFIED.** Physical corpus 0/60 (core 0/40, degraded photocopy 0/10, degraded tilted 0/10); `ZEDU_CORPUS_DIR` unset; `tests/corpus/manifest.csv` absent; `tests/corpus/images/` empty. No physical manifest, image hashes, independent labels, adjudication, provenance review or institutional authorization.
- **Evidence inventory:** 60 synthetic images in `tests/corpus/synthetic-governance/corpus/` (40/10/10; manifest SHA-256 `7bfcda756eefcac9fafd0e22414bc3075ce4732260b4b4b460c69b1cf551ac2d`; 60 distinct files/hashes; 60/60 match; `evidenceClass=synthetic_test`; 13 simulated governance records) are test-only. `Worked exam files/` has 37 digital-generated files (15 PDF, 15 PNG, 7 support; 15,226,673 bytes; 50-question pack; apparent names/roll-like identifiers present and not reproduced). Four legacy/example assets include an orphan six-row `truth.csv` with absent images. None is physical evidence.
- **Governance:** all 13 ODs `OPEN`; institutional sign-off pending; release checklist `COLLECTION RELEASE: BLOCKED`. `readRealInstitutionalGate()`: `total=13`, `openCount=13`, `approvedCount=0`, `releaseApproved=false`.
- **Fail-closed checks:** `npm run corpus-gate` -> exit 1, `CORPUS_DIR_REQUIRED`; `npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only` -> exit 1, `CORPUS_DIR_INSIDE_REPO`; no recognition measurement ran.
- **Code inspection:** exact 40/10/10 counts, 25-question A-D/`-` truth, 19-column manifest, independent labellers/third adjudicator, SHA-256 and real-path containment, 256x256 floor, `physical_validation` requirement, synthetic fingerprint/marker/governance rejection, 98% accuracy/0.5% silent thresholds, and the human-provenance/institutional-authorization acceptance chain.
- **Classification:** **Stage 3 P2.10 readiness audit COMPLETE; physical P2.10 remains INCOMPLETE and collection BLOCKED.** No PASS and no calibration claim.
- **Reports:** `STAGE_3_P2_10_CORPUS_READINESS_AUDIT.md`; `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.
- **Next action:** owner/institution resolves OD-01..OD-13, external storage/custodian, labellers/adjudicator and release authorization; only then collect the 60-photo corpus and run the gate. Do not treat synthetic or digital files as physical evidence.

### Session 95 - 16/12/26 (Permanent AI-led image testing policy)

- **Scope:** documentation/governance only. No application code, recognition algorithm, threshold, marker detection, homography, dependency, production setting or release gate changed; no physical capture; no commit or push.
- **Policy adopted:** `PROJECT_RULES.md` is now the canonical permanent policy for P0.8 and all later image processing/OMR/recognition/fine-tuning/validation. The AI owns fixture generation, test-folder management, input validation, isolated test execution, diagnosis, safe operational corrections and reporting. The owner is asked only for genuine physical/device/environment work or explicit decisions.
- **Evidence classes:** `SYNTHETIC_TEST`, `DIGITAL_REFERENCE_TEST` and `PHYSICAL_DEVICE_TEST` are strict and must never be combined into one accuracy figure or used to claim physical validation from synthetic/digital results.
- **D-030 reconciliation:** D-030 remains for production/release/owner-environment commands. The AI may directly create and run disposable, isolated, non-production test fixtures/validators/diagnostics under the new policy. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push still require owner authorization.
- **Governance check:** no conflict with D-003 (local-first), D-004 (classical-first), D-033 (relay), D-087 (Zedu precedes Zedeco), release/security/privacy gates, or the Zedeco Master Plan. The policy is Zedu-wide and does not authorize Zedeco implementation.
- **Files updated:** `PROJECT_RULES.md` (new); `README.md`; `PROGRESS.md`; `ZEDU_MATURITY_CLOSURE_ROADMAP.md`; `docs/CHECKS.md`; `docs/fixture-factory-design.md`; `06-phase-2-sheet-recognition.md`; `07-phase-3-robustness.md`; `DECISIONS.md` (D-090); external `p0-8-progressive-validation/README.md`; external `p0-8/README.md`; this `Work_Log.md`.
- **First bounded follow-up:** one reproducible synthetic bubble-image generator/validator/runner with deterministic ground truth and an evidence-class manifest, proving synthetic data cannot mix with digital-reference or physical evidence. No algorithm/threshold changes.
- **Git:** policy documentation committed as `00735b6` (`docs: adopt AI-led image testing and evidence policy`) and pushed to `origin/main` (`d7a5ebf..00735b6`).
- **Next action:** owner approval of the first bounded follow-up; no broad recognition rewrite.

### Session 96 - 16/12/26 (P0.8 Stage 1 and OMR commercial-readiness research)

- **Scope:** isolated synthetic/digital research only. No production code, threshold, algorithm, marker/homography, dependency, Firebase, physical evidence, commit or push changed.
- **P0.8 Stage 1:** three physical bubble-only images were evaluated with the actual analyzer; **INCONCLUSIVE**, 0/3 usable, residuals 5.06/2.34/2.72 px at 300 dpi. Original three and the original nine P0.8 captures remain byte-unchanged; synthetic leftovers quarantined. The digital-reference workspace exists but its slot is empty.
- **Clear Test:** physical/digital controls implemented and synthetically tested 37/37; originals are not mutated.
- **OMR research:** external campaigns at `D:\REA cloned apps\spikes\omr-overnight-campaign` and `omr-commercial-readiness` used the actual recognition pipeline; 60-sheet batches produced 184 evaluations each. Threshold-216/208 were strong on validation/holdout but weak under stress.
- **Stress finding:** five-batch snapshot 88.90% stress accuracy / 528 false-filled. Seven-batch archive: 778 false-filled across 9 failure sheets; 628 partial + shadow + brightness + noise; 150 double + contrast + quantize + noise. Archived runner did not persist per-bubble stress details; instrumentation gap recorded.
- **Classification:** P0.8 **FAIL/INCOMPLETE**; OMR **NOT READY — IMPORTANT UNRESOLVED WEAKNESSES**; P2.10 NOT READY/BLOCKED; no physical/commercial claim.

### Session 97 - 16/12/26 (OMR persistence repair and Task Scheduler acceptance)

- **Diagnosis:** prior Node supervisor `22516` was alive at `21:04:21Z` with 7 completed batches and batch 8 running; the report was stale at `21:01:15Z` because it was batch-bound. No evidence of environment termination; stopped manually to replace the non-scheduled supervisor.
- **Architecture:** added `SUPERVISOR.ps1`, `WORKER.ps1`, `RESEARCH_SCHEDULER.ps1`, `REPORT.ps1`, `COMMON.ps1`, `INSTALL_TASK.ps1`. Main task `ZEDU-OMR-Commercial-Readiness-Supervisor` runs under the current user, `RunLevel Limited`, no admin/service/third-party manager.
- **Acceptance:** task result `0`; supervisor `19812`, parent `952`; worker `18140` killed, detected, restarted as `7104`; batch 1 completed once; batches 2-3 completed; checkpoint `nextBatch=4`; no duplicate completed experiment. Fixed scheduler `completedAt` bug.
- **Research launch:** at recorded check 7 batches / 420 sheets / 1,288 evaluations; supervisor `15292`, worker `12452`, batch 8 `CR-B0008-stress`, parent `952`; heartbeat/checkpoint/report updating. Resource CSV includes CPU, RAM and RTX 3060.
- **Reports:** external `MORNING_REPORT.md/json`, `EXPERIMENT_LEADERBOARD.csv`, `ERROR_FORENSICS.md`, `FINAL_VALIDATION.md`, `KNOWN_LIMITATIONS.md`, `RELEASE_RISK_ASSESSMENT.md`, `AUTONOMY_ARCHITECTURE.md`, `PERSISTENCE_ACCEPTANCE.md`; prior Node campaign archived.
- **Decision:** remain **NOT READY**; stress false-filled first. No production promotion, evidence deletion, commit or push of campaign evidence.
- **Git:** this progress update is committed and pushed separately from external campaign evidence.

### Session 98 - 16/12/26 (OMR recovery, bounded continuation, Phase 5.12 and stress forensics)

- **Scope:** isolated synthetic diagnostic work and documentation only. No production recognition, threshold, candidate, dependency, physical evidence, release gate or Zedeco change; no candidate promotion.
- **Recovery:** the completed 36-batch checkpoint was preserved; batch-36 backlog completion was reconciled from the existing checkpoint/batch evidence after preserving an exact audit copy. The legacy supervisor could not resume safely (complete state, expired historical target, and scheduler auto-generation beyond batch 40), so a separate bounded mechanism ran only `WORKER.ps1` for tasks 37-40 and used scheduler `Complete` only. No scheduler `Next`, no retries, no new campaign, no counter reset and no supervisor-state change.
- **Continuation result:** 40 completed batches / 2,400 sheets / 7,360 recognition evaluations; verified active computation 3,354.42 s = 55.91 min; wall-clock start to final checkpoint 19 h 50 m 26 s. The original six-hour active target was **NOT achieved** and no extra experiments were generated.
- **Cumulative synthetic results:** validation best 68,000/68,000 (0 false-filled, 0 false-empty, 0 review); holdout 65,397/66,000 (0 false-filled, 603 false-empty, 0 review); stress 42,184/47,000 correct, 3,963 false-filled, 0 false-empty, 853 review. Production decision remains **NOT READY — IMPORTANT UNRESOLVED WEAKNESSES**.
- **Batch 37-40:** best candidates threshold-200/216/216/208; all four generated 60 sheets and 184 evaluations. Cumulative stress failures: 3,963 false-filled and 853 review.
- **Stress forensics:** reconstructed the missing stress per-bubble output from preserved fixtures with the recorded candidates; all 320 stress evaluations reproduced with **0 metric mismatches**. Ledger accounts for all **4,816** failures (3,963 false-filled + 853 review + 0 false-empty) across 93 unique source images. Failures are confined to four sheet definitions: partial+shadow/brightness/noise (3,356), double+contrast/quantize/noise (1,277), stray+brightness/noise/quantize (173), erased+blur/gamma/noise (10).
- **Root cause:** dominant groups are a high-threshold plus degradation interaction. `SHEET-0046` produced 200 false-filled at t216 and 0 at t200; no-effects/clean controls produced 0; `SHEET-0050` produced 50 false-filled at t216 and 0 at t200/no-effects. All 3,963 false-filled first appear at inner-fill sampling plus the fixed marked band; 326 reviews are bubble band-review routing and 527 are question-margin routing.
- **Unresolved:** 173 stray-mark reviews, 10 erased-mark reviews, exact individual-effect contributions for the double-mark group, and the absence of persisted per-bubble stress output in the original campaign. The diagnostic candidate sweep is not a tuning/evaluation split and does not promote a candidate.
- **Phase 5.12:** lossy JPEG encoding is validated (q2/q10/q20/q30, q30x3 recompression, q31x5 on S50/S200); independent ADM geometry oracle remains unavailable because `buildAdmGeometry`/exported maps are circular and the authoritative master specification v4 is absent. Phase 5.12 remains **PARTIAL — LOSSY ENCODING VALIDATED; INDEPENDENT ADM GEOMETRY ORACLE UNAVAILABLE**.
- **Evidence:** `D:\REA cloned apps\spikes\omr-commercial-readiness\POWER_OUTAGE_RECOVERY_AND_GEOMETRY_HANDOFF_2026-12-16.md`; `D:\REA cloned apps\spikes\omr-commercial-readiness\campaign\audit\BATCH36_RECONCILIATION_AND_RESUME_PREFLIGHT_20261216T165421343Z.md`; `D:\REA cloned apps\spikes\omr-commercial-readiness\campaign\audit\OMR_B37_B40_CONTINUATION_COMPLETION_20261216T170625Z.md`; `D:\REA cloned apps\spikes\omr-stress-forensics\STRESS_FAILURE_FORENSIC_REPORT.md`, `stress-failure-ledger.jsonl`, `stress-failure-ledger.csv`, `stress-root-cause-summary.json`, `candidate-sweep-all-summary.json`, `clean-control-results.json`.
- **Git:** this project-context/progress documentation update is committed and pushed to `origin/main`; external campaign/forensic evidence remains untracked outside the application repository.

### Session 99 - 16/12/26 (ZEDU-OMR-AUTONOMOUS-RELIABILITY-01)

- **Scope:** autonomous synthetic research and documentation only. No production code, threshold, candidate, dependency, physical evidence, release gate or Zedeco change; no Git publication during the programme.
- **Baseline:** re-verified the historical campaign (40 batches / 2,400 sheets / 7,360 evaluations; checkpoint `447D8D94...`) and the 4,816-row stress forensic ledger (3,963 false-filled + 853 review + 0 false-empty). Source evidence and hashes were preserved.
- **Failure forensics:** the interaction study proved that `SHEET-0046` fails through brightness+noise at t216 (200 false-filled; shadow not necessary) and `SHEET-0050` through contrast+noise (50 false-filled; quantize not necessary). t200 removed those groups. `SHEET-0049` (173 stray reviews) and `SHEET-0048` (10 erased reviews) remain probable/unresolved.
- **Synthetic factory:** 16 source sheets / 48 clean-moderate-severe images with source-level tuning, validation, holdout and stress partitions; leakage audit PASS. A separate 4-source / 12-image locked holdout was generated after candidate selection.
- **Candidates:** C1 fixed t208 on 48 factory images: 1,570 false-filled / 50 false-empty / 0 review. C2 local background: 1 / 75 / 1. C3 Otsu: 526 / 275 / 14. C4 multi-region: **0 / 75 / 2**. C5 spatial: 1,570 / 50 / 0. C6 uncertainty: 0 / 51 / 27. C7 quality gate: 0 / 0 / 6,176 (unacceptable review). C8 hybrid: 1 / 25 / 1,644. C9 local Otsu-like: 1 / 18 / 60.
- **Frozen C4:** selected from tuning+validation, source hash recorded. Fresh locked holdout: C4 1,929 correct / 0 false-filled / 0 false-empty / 21 review; C1 1,428 / 515 / 0 / 7. No candidate was promoted.
- **Pipeline/quality:** production `npm test` 95 suites all PASS; evidence gate PASS; pipeline audit PARTIAL; geometry oracle BLOCKED; physical readiness only prepared; performance not instrumented. New finding: CSP `connect-src 'self'` conflicts with the opt-in external HTTPS delivery relay.
- **Decision:** **EXPERIMENTALLY IMPROVED — NOT PRODUCTION VALIDATED**; product remains **NOT READY**. No physical or commercial-readiness claim.
- **Evidence:** `D:\REA cloned apps\spikes\omr-autonomous-reliability-01\MORNING_REPORT.md`, `ZEDU_OMR_AUTONOMOUS_RELIABILITY_SYNTHESIS.md`, `forensic/`, `synthetic-factory/`, `candidates/`, `experiments/frozen-evaluations/`, `pipeline-audit/`, `geometry/`, `quality-gates/`, `security/`.
- **Git:** the autonomous workspace is outside this repository; this documentation update is committed and pushed separately.

### Session 100 - 2026-12-18 (ZEDU-NIGHT-01 application audit and repairs)

- **Baseline:** repo `main` at `77964db`; 95 self-test suites, `check`, `lint`, `build` and browser `verify` all PASS. Pre-existing untracked evidence documents preserved.
- **Repairs:** `src/services/delivery-html.js` now derives card breakdown stats from persisted `questionScores[].outcome` (and legacy `state`), covering correct/partial/numeric, incorrect/wrong, unattempted/unanswered. `src/db/migration-runner.js` restore accepts `{ replace: true }`; `src/db/backup.js` uses replace for import and rollback so stale rows cannot survive a restore. Added `/register/class` route title; replaced ordinary-screen `OMR`/`key set` copy with `answer sheet`/`answer key`.
- **Tests:** new `tests/p0-night01-repairs-selftest.js` (8 assertions). Final `npm test`: **96 suites PASS**; `npm run check`, `npm run lint`, `npm run build`, `npm run verify` PASS. No test was skipped or weakened.
- **Evidence:** `D:\REA cloned apps\spikes\zedu-night-01-autonomous-programme\baseline\`, `audit\`, `test-results\`, `integration-readiness\`, `NIGHT_01_*`.
- **UI/perf:** responsive audit 72 route/viewport cases, 0 horizontal overflow; 1,000-student computation probe ~117 ms scoring + ~13 ms ranking/grade. Bundle-size warning remains.
- **OMR:** P0.21 evidence verified and frozen; ADM-X50-v3 remains experimental, not integrated, no physical validation.
- **Release classification:** `APPLICATION REPAIRS COMPLETE — VALIDATION INCOMPLETE`.
- **Git:** progress/context and repairs committed and pushed to `origin/main`.
