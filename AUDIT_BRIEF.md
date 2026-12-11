# Audit Brief — EvalBee Clone (`evalbee-clone` v0.0.0)

> Purpose: give reviewers a concrete, actionable scope so they can assess this
> build and produce ranked findings. Review the code here, not the predecessor.
>
> **Status note (11/12/26): this brief is historical and stale.** Current
> project state is in `PROGRESS.md`, `docs/CHECKS.md`, and
> `PROJECT_AUDIT_STAGE0.md`. Do not use the counts or test-tooling claims below
> as current status.

## 1. The app being reviewed

**What it does.** A local-first, browser-based OMR (Optical Mark Reading) exam
evaluation app. Full lifecycle: register students/classes/subjects → create
exams and answer keys → print OMR sheets → scan them (camera or PDF) with
ArUco-fiducial registration → auto-grade → reports, rankings and exports. No
server, no account, no cloud; all data lives in two IndexedDB databases.

**Who it's for.** Teachers / examiners at schools, tutoring centres and exam
bodies who grade paper exams offline, including a health/pharmacy faculty that
needs structured academic context (course/semester, question-by-question
analytics, question difficulty).

**Status.** v0.0.0. The "ADM bubble-sheet" family is complete and verified
(see `docs/CHECKS.md`): sheet templates ADM S50/S100/S150/S200, real-sheet
corpus tests, ADM reader, and the per-student bubble-sheet annotation
selftest (added this session). The rest of the predecessor parity (multiple
set keys, negative marking, partial credit, export formats) is in place; the
ML reach phase (a small classifier on review-queue crops) is not yet built.

## 2. Architecture to review

- **View** pattern: views extend a `View` base; mutations funnel through a
  single controller (`src/app.js`). `src/routes/index.js` is the route registry
  with dynamic `import()` loaders.
- **Recognition pipeline:** `src/services/` holds the OMR stack —
  `aruco-fiducials`, `homography`, `corner-search`, `sheet-geometry`,
  `thresholding`, `omr-reader`, `mark-confidence`, `key-selection`,
  `scoring`, `rank
ing`, `item-analytics`. Confidence layer + review queue routes ambiguous reads.
- **Data:** `src/db/` (two IndexedDB stores, real `migration-runner`, `seed`,
  `backup`, `catalogue`, `roll`). Schema is **additive only**.
- **Testing:** hand-written self-test **suites** in `tests/` (run via
  `node tests/run-tests.mjs`), Vitest config exists but matches no files yet
  (see CHECKS.md). Fixture factory is deterministic.
- **Vendored dependency:** `package/` is a vendored copy of `js-aruco2`
  (scan its LICENSE at `package/LICENSE.txt`).

## 3. Code quality — check these

- `textContent` only (no `innerHTML`), UI strings via `t()`, i18n in
  `src/i18n/`.
- Conventions in `plan/03-architecture-blueprint.md` §3.4 (6-digit right-
  justified rolls, `roundMarks()` × 1e6, CSV BOM/CRLF/quoted commas, relative
  paths, route-level dynamic imports).
- `src/db/migration-runner.js` has 3 pre-existing unused-variable warnings.

## 4. Security — look for

- No secrets currently (local-first; `.env` ignored). Confirm none are
  committed (`git ls-files | grep -iE 'key|secret|token|password'`).
- `backup.js` — validate imports; treat backup files as untrusted input.
- Export/format handling (PDF via `jspdf`, Excel via `exceljs`) — ensure no
  SSRF / path traversal via crafted exam/sheet names.
- Opt-in SMTP hook (P4.3) in settings — disabled by default; if enabled,
  credential handling and user-facing email must be safe.

## 5. Known issues / risky areas (from this session)

1. **Chunk-size warning** — `results-list-view` bundle ~942 kB minified / 272 kB
   gzipped. Candidate for code-splitting. (Low)
2. **`verify-app.mjs` smoke runner timed out** on the 6th route in this
   environment; likely a Playwright/browser issue, not confirmed an app bug.
   Re-run once browsers are installed. (Low — needs reproduction)
3. **`test:unit` (Vitest) matches no files** — unit tests live in the self-test
   suites, not the Vitest matcher. If Vitest is intended as the unit runner,
   the include patterns need targets. (Medium — test-tooling question)

## 6. Dependencies to review

`js-aruco2` (vendored), `jspdf`, `exceljs`, `fflate`, `jsqr`,
`qrcode-generator`, plus Vite/Vitest/Workbox toolchain. All 661 transitive
components currently pass `check-licenses` (MIT/Apache-2.0/BSD only). Two
**extraneous** depth-0 packages (`path2d-polyfill`, `pdfjs-dist`) — investigate.

## 7. Performance & scalability

- Largest bundle (`results-list-view`) — measure LCP / code-splitting.
- Two IndexedDB stores — scale of students/exams before performance changes.
- Real-sheet recognition throughput on the corpus.

## 8. Accessibility

- Keyboard nav, ARIA on views, color contrast (OMR sheet rendering), PWA
  installability (D-031 gate).

## 9. Usability

- Register → exam → sheet → scan → result flow; review queue clarity for
  ambiguous reads.

## 10. Testing — coverage questions

- Self-test suites (35 suites / 1597 assertions, all green) vs Vitest. Are the
  suites sufficient for the recognition pipeline and data layer?
- Fixture determinism and real-sheet corpus coverage.

## 11. What could NOT be verified (and how)

| Item | Why | How a reviewer can verify |
| --- | --- | --- |
| Live app smoke render | Playwright timed out (env. issue) | `npm run dev`, open each route in `docs/screenshots/README.md` |
| Playwright browsers | May not be installed here | `npx playwright install` |
| Offline PWA reload | Playwright network-cut-off limitation | `npm run test:installability` (cache-version bump passed) |
| SMTP hook | Disabled by default, not exercised | Enable in settings and send a test email |

## Reviewer output requested

For each finding: **severity (High/Medium/Low)**, one-line description, file +
line refs, suggested fix, and priority in a roadmap. Lead with the Highs.
