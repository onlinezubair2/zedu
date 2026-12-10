# Check Log — EvalBee (evalbee-clone)

Results of the standard validation gates. Commands run from the project root
using PowerShell (`pwsh`) on Windows (Node, Vite 5).

> The project uses hand-written self-test **suites** in `tests/`
> (run through `node tests/run-tests.mjs`), NOT the Vitest `*.test.js` matcher.
> `test:unit` intentionally matches no files (see below).

## Summary (last verified 2026-12-09, post Rev4 exam-production module)

| Check | Command | Result |
| --- | --- | --- |
| Self-test suites | `npm test` | **Green — 65 suites / 2764 assertions, 0 failed** |
| Static checks (imports/exports) | `npm run check` | **Green — 111 modules resolve, 7 bare imports declared, 7 runtime deps used** |
| ESLint | `npm run lint` | **Green — 0 errors, 0 warnings** |
| Production build | `npm run build` | **Green** (pre-existing >500 kB chunk warning; SW caches 51 files) |
| License audit | `npm run check-licenses` | **Green — 659 components within the allowed set** |
| Sheet-preset audit | `npm run check-sheet-print` | **Green — 200/200 checks** |
| ADM template validation | `npm run validate-adm` | PASS on all 4 templates (geometry, PDF, QR, markers, map, render→scan→score round-trips) |
| PWA installability | `npm run test:installability` | Green (13 passed; offline-reload sub-test skipped — Playwright limitation) |
| Vitest unit matcher | `npm run test:unit` | No test files (expected; suites are under `tests/`) |
| Physical corpus (P2.10) | `npm run corpus-gate` | **Not run** — owner task (needs printed/filled/photographed sheets) |

## Detail

### `npm test`
`node tests/run-tests.mjs` — runs every `*-selftest.js` child process.
**Green — 66 suites / 2883 assertions, 0 failed.**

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

Recent additions: `sheet-catalogue-selftest.js` (61), `adm-reader-scale-selftest.js` (71: 200-DPI radius scaling, all ADM templates, identity, answers, blanks, multi-mark review, failure propagation) and
`ui-redesign-selftest.js` (38: route-family active nav, workflow-bar states,
Results-row keyboard access).

### `npm run check`
Imports / exports / dependency resolution: **Green (111 modules)** — 0 unresolved,
0 bare undeclared imports, 0 unused runtime deps.

### `npm run lint`
`eslint src` — **0 errors, 0 warnings.**

### `npm run build`
`vite build && node scripts/build-sw.mjs` — Green. Service worker precaches ~51
files (~2.2 MB). Pre-existing chunk-size warning (>500 kB) — not new.

### `npm run check-licenses`
`license-checker` on the transitive tree — **662 components** within MIT /
Apache-2.0 / BSD / ISC. (`mammoth` was trialled for DOCX then removed because it
pulls `argparse -> PSF-2.0`; DOCX is built on the existing `fflate` dependency.)

### `npm run check-sheet-print`
`node scripts/sheet-preset-audit.js` — **200/200 checks** (EVB + ADM presets).

### `npm test:installability`
`node tests/check-installability.mjs` — 13 passed; offline-reload sub-test skipped
(Playwright network-cut-off limitation).

### `npm run test:unit`
`vitest run` — no `*.test.js` files (expected). Unit-level coverage lives in the
self-test suites, not the Vitest matcher.

## Notes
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
  ADM bubble sampling for 200-DPI PDFs + honest decode/review reporting).
- Physical print→photo validation (P2.10), the real-device spike (P0.8), and the
  baseline/final UI screenshots (360/1440 px, both themes) remain owner tasks.

## Run summary
- `npm install` — dependency tree present and resolvable (lock file committed).
- `npm run dev` — `vite` → http://localhost:5173/ (development).
- `npm run build` — produces `dist/` + service worker.
- `npm run preview` — serve the production build.
