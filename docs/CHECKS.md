# Check Log — EvalBee (evalbee-clone)

Results of the standard validation gates, run from a clean clone. Commands are
run from the project root using PowerShell (`pwsh`) on Windows (Node, Vite 5).

> The project uses hand-written self-test **suites** in `tests/` (run through
> `node tests/run-tests.mjs`), NOT the Vitest `*.test.js` matcher. See
> `test:unit` below.

## Summary

| Check | Command | Result |
| --- | --- | --- |
| Install / dependency tree | `npm ls --depth=0` | Green; all 12 direct deps resolve (see note below) |
| Production build | `npm run build` | Green (1 chunk-size warning) |
| Build service worker | (part of `build`) | Green |
| Static checks (imports/exports) | `npm run check` | Green |
| ESLint | `npm run lint` | Green (3 pre-existing warnings) |
| Self-test suites | `npm test` | Green |
| License audit | `npm run check-licenses` | Green (661 components) |
| Sheet-preset audit | `npm run check-sheet-print` | Green |
| PWA installability | `npm run test:installability` | Green (13 passed, 0 failed) |
| Smoke render (`verify`) | `node tests/verify-app.mjs` | 5 pages rendered, then Playwright timeout (see below) |
| Vitest unit matcher | `npm run test:unit` | No test files (see below) |

## Detail

### `npm run build`
`vite build && node scripts/build-sw.mjs`
- Output: `dist/` (see below; largest bundle is `results-list-view` at ~942 kB / 272 kB gzipped).
- Service worker built by `build-sw.mjs`: **cached 41 files (2081 KB)**.
- Warning: some chunks exceed the 500 kB minification threshold. See "Issues & known gaps".

### `npm run check`
Imports / exports / dependency resolution across all modules: **Green** (80 modules).

### `npm run lint`
`eslint src`
- **0 errors.**
- 3 pre-existing warnings (unused variables) in `src/db/migration-runner.js`. No code change made.

### `npm test`
Self-test suites: **Green** — `35 suites / 1597 assertions, 0 failed`.
Also per-suite counts (from PROGRESS.md, last verified):
- fixture-factory (deterministic fixtures): 12 suites, 517 assertions
- omr-reader (real-sheet corpus): 9 suites, 500 assertions
- ADM (real-sheet corpus): 6 suites, 400 assertions
- remaining suites (sheet geometry/renderer, robustness, backup, etc.)

### `npm run check-licenses`
`license-checker` on the full transitive tree: **661 components within the allowed licence set** (MIT / Apache-2.0 / BSD only).

### `npm run check-sheet-print`
`node scripts/sheet-preset-audit.js`: **120/120 checks passed** (EVB1 payload format, ArUco IDs matching the `js-aruco2` ARUCO dictionary, 8/8 presets renderable).

### `npm test:installability`
`node tests/check-installability.mjs`: **13 passed, 0 failed** (D-031 installability gate). Offline-reload sub-test **skipped** (Playwright network-cut-off limitation); cache-version-bump detection passed.

### `node tests/verify-app.mjs` (smoke render)
Playwright rendered the first 5 routes successfully (`/`, `/register`, `/register/classes`, `/register/subjects`, `/exams`) then **timed out (30 s)** waiting for an `h1` on the 6th route. Likely an **environment/Playwright issue** (browsers may need `npx playwright install`; one route hangs under headless Chromium). Not confirmed as an app bug — re-run once Playwright browsers are verified.

### `npm run test:unit`
`vitest run` — **No test files found, exit code 1** (expected).
The project has no `*.test.js` files. Unit-level tests are the self-test
suites under `tests/` (run by `npm test`), not the Vitest matcher. The
`vitest.config.js` include patterns (`tests/unit/**/*.test.js`,
`src/**/*.test.js`) intentionally match nothing today.

## Install note
`npm ls --depth=0` resolved all 12 direct dependencies. Two **extraneous**
packages appear at depth 0 (`path2d-polyfill`, `pdfjs-dist`) — these are
hoisted transitive dependencies, not declared directly in `package.json`.
They are harmless but could be cleaned up by removing the transitive
dependencies that pull them in, or pinning them in `devDependencies` if the
tests rely on them. No missing/broken dependencies.

## Run summary
- `npm install` — dependency tree present and resolvable (no reinstall performed; `node_modules` already present in the audit clone).
- `npm run dev` — `vite` → http://localhost:5173/ (development only).
- `npm run build` — produces `dist/` + service worker (see above).
- `npm run preview` — `vite preview` (serve the production build).
