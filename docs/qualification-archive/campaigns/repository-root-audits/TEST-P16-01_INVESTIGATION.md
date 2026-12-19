# TEST-P16-01 Investigation

**Task:** P1.6 export and chart test coverage
**Repository:** `onlinezubair2/zedu`
**Date:** 11/12/26
**Status:** Stage 1 investigation complete. No test or production changes made.

---

## 1. Repository preflight

| Item | Actual value |
|---|---|
| Repository root | `D:\REA cloned apps\evalBee v2` |
| Branch | `main` |
| HEAD | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| HEAD subject | `docs: record P4.5 acceptance for connected-stage scope` |
| Live `origin/main` | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| Local `origin/main` | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| Staged | None |
| Unstaged tracked | `DECISIONS.md`, `PROGRESS.md`, `README.md`, `Work_Log.md`, `docs/CHECKS.md`, `docs/limitations.md`, `src/app.css`, `src/i18n/en.js`, `src/views/exams/exam-form-view.js`, `src/views/scan/scan-review-view.js` |
| Untracked | 47 files, including `DOC-RECON-01_AUDIT.md`, `REVIEW_QUEUE_EXPORT_INVESTIGATION.md`, `src/services/review-export.js`, the class-picker/review-export tests, and the previously preserved work files |

All existing modifications and untracked files were preserved. No destructive Git operation was used.

---

## 2. Implementations and existing coverage

| Area | Existing implementation | Existing coverage | Missing verification | Proposed test |
|---|---|---|---|---|
| `buildCSV()` | `src/services/reports.js:78-103`. Uses `gateResults()` and `buildCsv()` from `src/utils/helpers.js:94-106`. Emits header `roll,name,correct,wrong,unanswered,total,percent,grade,rank,percentile,status` plus complete rows; optional `includePending` marks pending rows. | No direct test calls `buildCSV()`. `buildExcel()`/`buildJSON()` are covered by `tests/report-export-selftest.js:115-124`. `_escapeCsvCell()` in the Results view is covered by `tests/views-selftest.js:211-222`; SIS formula protection is covered by `tests/sis-export-selftest.js:145-156,194`. | Header/column order; row values; multiple results; empty set; missing optional values; CSV quoting/escaping of commas, quotes and newlines; Unicode; pending inclusion/exclusion; no input mutation; actual formula-neutralization responsibility. | New direct tests in a focused self-test (or the existing report-export suite): call `buildCSV()` with typed results; parse the CSV with the existing `parseCsv()` helper; assert headers, values, quoting, BOM/CRLF, pending behavior, Unicode, empty input and immutability. |
| `buildCombinedPDF()` | `src/services/reports.js:215-280`. Uses jsPDF, `gateResults()`, summary statistics, optional `charts` (`{ title, canvas }`), `canvasToJpeg()`, `doc.getImagePropertiesFromBinary()`, `doc.addImage()`, and `BRAND.FOOTER`. Returns `doc.output('arraybuffer')`. | No direct test calls `buildCombinedPDF()`. `buildResultCardPDF()`/`buildClassResultsPDF()` are covered by `tests/report-export-selftest.js:70-113`; `buildPerStudentPDFs()` by `tests/reports-selftest.js:126`. | Valid PDF output; summary handling; multiple results/charts; empty results; pending warning; invalid/missing chart canvas error; no mutation of results/exam. | New direct tests using the existing jsPDF + canvas-stub approach in `tests/report-export-selftest.js` (or a focused suite): valid `%PDF-` header and page count; empty results; multiple results; one/two chart stubs with a small valid JPEG `toBlob`; invalid chart canvas rejects; deep-clone input before/after for immutability. |
| Pixel-sampling chart test | `src/services/report_charts.js`: `drawScoreBarChart`, `drawComparisonChart`, `drawHistogram`, `drawKeyGrid`, `drawAnswerSheetAnnotation` draw on a Canvas2D context. `canvasToJpeg()` uses `canvas.toBlob`. | No pixel-sampling test. `tests/report-export-selftest.js` uses a no-op canvas stub and only tests PDF byte/page presence. | Real rendered pixels; expected chart region has non-background pixels; empty/zero data does not create a false positive; determinism; no false pass from canvas existence. | New `scripts/verify-report-charts.mjs` using the existing Vite dev server + Playwright pattern: import `/src/services/report_charts.js`, create a real canvas, draw a chart, read `ctx.getImageData()`, and assert non-white pixels in the expected bar region. Draw a zero/empty chart and assert the same region has no bar pixels. |

---

## 3. `buildCSV()` test specification

### Existing behavior

- `gateResults()` splits complete and pending results.
- Complete rows are always included.
- Pending rows are included only when `includePending === true` and receive `status: pending-review`.
- `buildCsv()` prepends a UTF-8 BOM and joins rows with CRLF.
- `escapeCsvField()` quotes fields containing `"`, `,`, CR or LF and doubles embedded quotes.
- Missing optional values fall back to `''`, `0`, or the result’s status.
- `exportStats()` derives correct/wrong/unanswered from `stats` or `questionScores`.

### Important formula-injection finding

`buildCSV()` does **not** neutralize leading spreadsheet formula characters. It delegates to `escapeCsvField()`, which only applies RFC 4180 quoting. Formula neutralization currently exists in two other places:

- `src/views/results/results-list-view.js:400-406` `_escapeCsvCell()` is used by the Results CSV button and is covered by `tests/views-selftest.js`.
- `src/services/sis-export.js` applies its own text-field formula guard; `tests/sis-export-selftest.js` covers it.

This is a **scope finding, not a test failure to hide**. The new `buildCSV()` tests should verify the actual contract: a formula-shaped name is a single quoted CSV field, but `buildCSV()` does not prepend a formula guard. If the owner expects `buildCSV()` itself to neutralize formulas, that is a production change outside this tests-only task and requires separate authorization. Do not write a test that falsely claims `buildCSV()` sanitizes formulas.

### Proposed assertions

1. Header order is exactly the current 11 columns.
2. Two complete results produce two data rows with the correct values.
3. Pending results are excluded by default and included with `includePending: true`.
4. Empty result set still produces the header (and no data rows).
5. Missing optional fields produce the documented fallbacks.
6. Commas, quotes and newlines are quoted/escaped correctly; `parseCsv()` round-trips the values.
7. Unicode names remain intact.
8. A formula-shaped name remains a single quoted field; the test documents that `buildCSV()` itself does not add formula neutralization.
9. The input results array and objects are not mutated.
10. The BOM and CRLF conventions are preserved.

---

## 4. `buildCombinedPDF()` test specification

### Existing behavior

- Returns an ArrayBuffer containing a PDF generated by jsPDF.
- Summary includes total students, mean, median, top score, and a red pending warning when pending results exist.
- Charts are optional; each chart’s canvas is converted via `canvasToJpeg()` and embedded.
- A chart canvas whose `toBlob` returns null causes `canvasToJpeg()` to reject; `buildCombinedPDF()` does not catch that rejection.
- There is no filename inside the function; the caller chooses any download name.
- The footer uses `BRAND.FOOTER`.

### Proposed assertions

1. `buildCombinedPDF([], exam)` returns a valid PDF (`%PDF-` header) with at least one page.
2. Multiple complete results produce a valid PDF; page count is at least one and output is non-trivial.
3. Pending results remain counted in the summary warning but are not treated as complete in the score statistics.
4. No charts is a valid call.
5. One and two chart canvases with a valid tiny JPEG `toBlob` return a valid PDF; output size grows when charts are added.
6. A chart canvas whose `toBlob` returns null rejects rather than producing a false success.
7. The results array and exam object are not mutated.
8. Assertions use meaningful PDF properties (signature, page count, non-trivial size), not brittle binary internals.

The test should use the same canvas-stub approach as `tests/report-export-selftest.js`, plus a small valid JPEG fixture for `toBlob`. No dependency is required.

---

## 5. Pixel-sampling chart test feasibility

### Environment finding

The repository has `canvas` as a devDependency, but its native binding is not usable in this environment:

```text
Error: Cannot find module '../build/Release/canvas.node'
```

So a Node-canvas pixel test is not currently feasible without rebuilding or installing native tooling, which this task forbids.

### Proposed browser approach

Use the existing browser-test infrastructure:

- Start a Vite dev server (same pattern as `scripts/verify-quickscan-decoder.mjs`).
- Launch Playwright Chromium (already a devDependency).
- In `page.evaluate()`:
  - `const charts = await import('/src/services/report_charts.js')`.
  - Create `document.createElement('canvas')` with a known size.
  - Call `drawScoreBarChart(canvas, { means: [60, 80], medians: [50, 70], subjects: ['Math', 'Physics'] })`.
  - Read `canvas.getContext('2d').getImageData(...)`.
  - Count pixels that differ from white in the expected first-bar rectangle.
- Assert the expected bar region contains non-background pixels.
- Draw a zero-data chart (`means: [0,0], medians: [0,0]`) and assert the same bar region contains no bar pixels, proving the test does not merely pass because a canvas exists.
- Optionally draw `drawComparisonChart` with zero and non-zero values for a second chart family.
- Run synchronously; no timers or arbitrary waits.

This is deterministic, uses the actual chart implementation, and requires no new dependency.

---

## 6. Proposed test organization

- **Node self-test:** extend `tests/report-export-selftest.js` with direct `buildCSV()` and `buildCombinedPDF()` cases, because it already owns the jsPDF/canvas-stub setup and PDF page-count helper. Alternatively, add a focused `tests/p16-export-coverage-selftest.js`; extending the existing suite is smaller and avoids duplicate helpers.
- **Browser test:** add `scripts/verify-report-charts.mjs`, following the existing Vite + Playwright script convention. Run it explicitly in Stage 3 and report its checks; it is not part of `npm test` (matching existing browser scripts).
- Do not modify production files.
- Do not modify existing tests to make new assertions pass.
- Do not add dependencies.

---

## 7. Risks and stop conditions

- **Formula-injection scope:** `buildCSV()` does not sanitize formulas; the Results view and SIS export do. If the owner requires `buildCSV()` itself to neutralize formulas, stop and request authorization for a production change. Do not encode a false sanitization claim in a test.
- **`buildCombinedPDF()` chart fixture:** jsPDF must receive valid JPEG bytes from the canvas stub. A tiny valid JPEG fixture is needed; if jsPDF cannot parse it, report the blocker rather than weakening the assertion.
- **Pixel test:** requires Chromium via the existing Playwright dependency. If Chromium cannot launch in the environment, report the blocker; do not replace it with a canvas-existence assertion.
- **No production changes are anticipated** for the three coverage gaps as currently implemented.

---

## 8. Recommendation

Proceed with Stage 2 using:

1. Direct `buildCSV()` tests in `tests/report-export-selftest.js` (or a focused P1.6 suite).
2. Direct `buildCombinedPDF()` tests in the same suite.
3. A new `scripts/verify-report-charts.mjs` Vite + Playwright pixel-sampling test.

The formula-sanitization nuance must be recorded honestly in the final report. No production-code changes are authorized by this investigation.

---

## 9. Stage 2 blocker discovered (11/12/26)

Stage 2B cannot be completed without a production-code change. Direct execution of the actual `buildCombinedPDF()` with one chart fails:

```text
Error: doc.getImagePropertiesFromBinary is not a function
```

Evidence:

- `src/services/reports.js:247` calls `doc.getImagePropertiesFromBinary(imgData)`.
- The installed jsPDF is **4.2.1** (`node_modules/jspdf/package.json`).
- jsPDF 4.2.1 exposes `getImageProperties()`, not `getImagePropertiesFromBinary()`.
- A direct Node invocation with a canvas stub (`toBlob` returning a valid image payload) fails at the call above.
- `buildCombinedPDF(results, exam)` with **no charts** succeeds: 3707 bytes, `%PDF-` header.
- The chart-embedding path is therefore broken for any non-empty `charts` array.

This is a genuine production defect. The task authorization is tests-only and explicitly says to stop and report a production defect rather than fixing it. Stage 2 tests and the browser pixel-sampling script have therefore **not** been added. No production or test files were changed beyond this investigation report.

Required owner decision: authorize a production fix to `buildCombinedPDF()` (for example, use the supported jsPDF image-properties API or avoid the removed method), then re-run TEST-P16-01 Stage 2. Alternatively, narrow the approved coverage to omit the chart-embedding PDF case and document the defect as an open P1.6 gap.
