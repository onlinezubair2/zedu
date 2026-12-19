# Review-Queue Export Investigation

**Task:** Stage 1 — read-only investigation
**Repository:** `onlinezubair2/zedu`
**Date:** 11/12/26
**Status:** Investigation complete; implementation not started. Awaiting owner approval.

---

## 1. Repository state

| Item | Actual value |
|---|---|
| Repository root | `D:\REA cloned apps\evalBee v2` |
| Branch | `main` |
| HEAD | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| HEAD subject | `docs: record P4.5 acceptance for connected-stage scope` |
| Live `origin/main` | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| Local `origin/main` | `4aa2223bc0686ab830943ab3918826d5a67feb3c` |
| Staged | None |
| Unstaged tracked | `PROGRESS.md`, `Work_Log.md`, `src/app.css`, `src/i18n/en.js`, `src/views/exams/exam-form-view.js` |
| Untracked | 43 files: the 42 pre-existing untracked files plus `tests/exam-form-class-picker-selftest.js` |
| Remote relationship | Local `main` is synchronized with live `origin/main` (0 ahead, 0 behind) |

All existing modifications and untracked files were preserved. No repository file was changed by this investigation except the creation of this report.

---

## 2. What the Review Queue Export button currently does

**CONFIRMED:** the button is still a non-functional toast stub.

- `src/views/scan/scan-review-view.js:188-205` renders the gate and the Export button. The button is disabled when `resultStatus(this.result) !== 'complete'`.
- `src/views/scan/scan-review-view.js:207-213` implements `_export()`:
  - if the result is not complete, it shows `review.exportBlocked` and returns;
  - if complete, it shows `review.exported` (“Export started.”) and returns.
- No `Blob`, `downloadBlob`, route navigation, file write, or export service is called.
- `src/i18n/en.js:649-652` defines `review.export` and `review.exported`.
- `DECISIONS.md:623` explicitly records the known “review `_export()` toast stub”.
- `PROGRESS.md:1106` records the same known stub.
- `appendix-c-source-mapping.md:31` classifies the predecessor review Export button as **PARTIAL**.

**Conclusion:** clicking Export after resolving all items lies to the user: it says an export started, but nothing is produced.

---

## 3. Data available in the Review Queue

The view operates on one result object supplied through navigation state:

- `src/views/scan/scan-review-view.js:68-75`: `_resultFromContext()` reads `ctx.state.result` or `_providedResult`.
- It does **not** load a result from the database by query id. A cold `/scan/review` has no result and renders `review.noResult`.
- `src/ui/workflow-bar.js:7-9,32,50` disables Review Scans when there is no live review context.

The result record shape is produced by `buildResultFromScan()` in `src/services/grade-scan.js:43-116` and includes:

- identity: `examId`, `setId`, `rollNumber`, `studentId`, `studentName`, `sheetId`, `templateId`, `testId`, `createdAt`, `identitySnapshot`;
- scores: `totalScore`, `maxMarks`, `percentage`, `grade`, `rank`, `percentile`, `sectionScores`, `subjectScores`, `questionScores`;
- recognition evidence: `reads[]` (question, option, fill ratio, confidence, reasons, set/digit diagnostics);
- review trail: `reviewItems[]` with `id`, `questionId`, `reason`, `state`, `note`;
- status: `status` (`complete` / `pending-review`), `attachment`, `metadata`.

### Important review-decision limitation

`src/views/scan/scan-review-view.js:160-186` `_resolve()` pushes a decision (`accepted`, `marked-empty`, `rejected`) into `this.auditLog`, then calls `resolveReviewItem()`.

`src/services/results.js:73-78` `resolveReviewItem()` only changes the item to `state: 'resolved'`; it does not store the decision type on the result. The `auditLog` is in-memory and is lost on reload. Therefore:

- persisted review items can tell us **what was reviewed and that it was resolved**;
- they cannot tell us, after reload, whether it was accepted, rejected, or marked empty;
- the decision type is available in the audit export only if the export happens in the same session that made the decisions.

This affects what a review export can honestly claim.

---

## 4. Existing export capabilities that can be reused

### JSON — strongest reuse candidate

`src/services/reports.js:173-202` `buildJSON(results, exam, includePending)` already:

- gates results through `gateResults()` (complete vs pending);
- includes roll, name, total, percent, rank, percentile, grade, status, stats, outcomes, section/subject totals;
- includes `reads[]` and `reviewItems[]`;
- supports `includePending: true`, marking pending records as `pending-review`.

This is the richest existing serializer for a single review result.

### CSV — summary only

`src/services/reports.js:78-103` `buildCSV()` emits one summary row per result:

`roll, name, correct, wrong, unanswered, total, percent, grade, rank, percentile, status`

It does **not** include review items, reasons, decisions, timestamps, or per-question reads. It is not sufficient for a review audit.

### Excel — same summary shape

`src/services/reports.js:112-152` `buildExcel()` mirrors the CSV columns. It also does not include the review trail.

### PDF — finalized report artifacts

`src/services/reports.js:501-574` `buildResultCardPDF()` and `:564-674` `buildClassResultsPDF()` are report/card builders. They are heavier, geared to finalized/provisional result presentation, and are not the smallest or clearest review-audit artifact.

### Shared download helper

`src/services/download.js:11-24` `downloadBlob(data, filename, mime)` is the established browser-download mechanism. It must be reused rather than creating another link/object-URL implementation.

### Results UI precedent

`src/views/results/results-list-view.js:185-301` shows the existing pattern:

- load exam/results through application methods;
- build content with a service;
- call `downloadBlob()`;
- show a success toast only after the download call;
- show an explicit failure toast on exception.

This is the convention the review export should follow.

---

## 5. Export options and contents

### Option A — Navigate to Results instead of exporting

Change the button to “Open Results” and route to `/results?examId=...` or `/results/detail?id=...`.

- **Smallest change**, but it is navigation, not an export; the task asks for an export workflow.
- Exports on Results cover the whole exam/result set, not the review audit of this one result.
- It would not address the review trail/decision data.

**Not recommended as the primary solution.**

### Option B — Review Audit JSON (recommended)

Reuse `buildJSON([result], exam, true)` and wrap its payload with review-specific metadata:

```json
{
  "formatVersion": "1.0",
  "exportType": "review-queue-export",
  "artifactKind": "review-audit",
  "draft": false,
  "exportedAt": "...",
  "exam": { "id": "...", "name": "..." },
  "result": {
    "id": "...",
    "examId": "...",
    "rollNumber": "...",
    "studentName": "...",
    "setId": "01",
    "testId": "001",
    "sheetId": "...",
    "status": "complete",
    "total": 42,
    "percent": 84,
    "grade": "A"
  },
  "reviewSummary": { "total": 3, "resolved": 3, "open": 0 },
  "reviewItems": [ ... ],
  "auditLog": [ ... ],
  "decisionPersistence": "session-only",
  "reads": [ ... ],
  "questionScores": [ ... ]
}
```

Advantages:

- an actual file, not a toast;
- reuses the existing JSON serializer and `downloadBlob`;
- preserves the review trail, reads, and result identity;
- explicitly distinguishes the artifact from a finalized results export;
- no new dependency and no schema change;
- supports a clear filename such as `review-<examId>-<roll>.json`.

### Option C — Review-item CSV

Emit one row per review item:

`examId, resultId, roll, studentName, questionId, reason, state, option, fillRatio, confidence, decision, decisionAt`

- spreadsheet-friendly;
- smaller than JSON;
- loses the full result payload and per-question reads;
- decision types are only available for the current session (same limitation as JSON).

This is a reasonable secondary format but less complete than JSON.

### Option D — Review PDF

Use a report/card builder to embed review items and the annotated sheet.

- most visually useful;
- heaviest implementation;
- risks looking like a finalized result card;
- more work than the task requires.

**Not recommended as the first implementation.**

---

## 6. Unresolved and incomplete records

Current behavior and the existing invariant:

- `resultStatus()` in `src/services/results.js:17-26` returns `pending-review` while any review item is unresolved.
- `_renderGate()` disables Export when the result is not complete.
- `_export()` defensively re-checks completeness.
- `DECISIONS.md:78-82` (D-012) requires exports to gate on `status = complete`.
- `06-phase-2-sheet-recognition.md` §6.7 requires the same gate.

**Recommended handling for this task:** keep the complete-only gate. An unresolved result must not be exported as valid or final. The existing disabled button and `review.exportBlocked` message remain correct.

If the owner later wants an escalation/draft export while items are open, it should be a separate, clearly labeled “Export review status (draft)” action with `draft: true` and open items listed. That would be a product decision beyond this correction and should not be silently folded into the current Export button.

---

## 7. Distinguishing a review export from finalized results

The export must not be named or shaped like the existing results export:

- `exportType: "review-queue-export"`;
- `artifactKind: "review-audit"`;
- `draft: false` (or true only for a future owner-approved draft export);
- `result.status` and `reviewSummary` included;
- filename prefix `review-` rather than `results-`;
- success message says “Review audit exported,” not “Results exported”;
- the existing Results JSON export remains `results-<examId>.json` and is unchanged.

This makes the artifact self-describing even when opened outside the app.

---

## 8. Files that would need modification (Option B)

| File | Purpose |
|---|---|
| `src/services/review-export.js` (new) | Pure `buildReviewExport({ result, exam, auditLog })` wrapper around `buildJSON`; review summary; artifact metadata; filename helper |
| `src/views/scan/scan-review-view.js` | Replace `_export()` toast with real build/download/error handling; obtain exam metadata through `app.getAllExams()` or an existing app read method; keep the complete gate |
| `src/i18n/en.js` | Correct Export labels/feedback: e.g. “Export review audit (JSON)”, success, failure, no-result/blocked |
| `tests/review-export-selftest.js` (new) | Focused pure-service and view-level regression tests |
| `PROGRESS.md`, `Work_Log.md` | Stage 3 documentation after implementation and verification |
| `docs/limitations.md` (optional) | Document the JSON format and the session-only decision log limitation if the owner wants it in limitations |

No changes would be made to IndexedDB, schemas, OMR, scoring, ranking, analytics, SIS, P4.5, or Results export contracts.

---

## 9. Tests that would be needed

### Pure service tests

1. Complete result with resolved review items produces valid JSON.
2. `exportType`, `artifactKind`, `draft`, and `reviewSummary` are correct.
3. Review items and `reads` are preserved.
4. Audit log entries are included when supplied.
5. Empty review list produces a valid zero-item audit export.
6. Filename is correct and sanitized (`review-<examId>-<roll>.json`).
7. Result payload is not mutated.
8. `buildJSON` result shape remains unchanged for existing Results exports.

### View tests

1. Complete result → Export calls the download path with the expected content/filename.
2. Pending/unresolved result → Export is disabled; no download; `review.exportBlocked` shown if invoked.
3. Export failure → explicit failure toast, no false success message.
4. No result loaded → no export action.
5. Existing review rendering, gating, audit-tab, and resolve behavior do not regress.

### Browser test (if feasible)

- Seed/navigate to a complete review result, click Export, intercept the download, and validate the JSON artifact.
- Confirm an unresolved result leaves the Export button disabled.
- Confirm the Results export remains unchanged and produces `results-<examId>.json`.

---

## 10. Risks, limitations, and owner decisions

### Risks

- **Decision types are not persisted.** The export can include persisted review item states and, only within the same session, the in-memory audit log. After reload, accept/reject/mark-empty distinctions are unavailable. Do not invent them.
- The Review Queue depends on navigation context; a cold route has no result. The export cannot be made available from a cold route without a separate result-loading change.
- A review export includes `reads[]` and may be larger than a summary CSV; this is acceptable for one result but should be documented.
- Wrapping `buildJSON` must not alter the existing Results JSON contract.
- Filenames must be sanitized; a blank roll should fall back to a safe identifier.

### Owner decisions required before Stage 2

1. **Format:** approve Review Audit JSON (recommended), or choose review-item CSV or navigation-to-Results instead.
2. **Incomplete records:** confirm the Export remains blocked until the result is complete (recommended), or authorize a separate clearly marked draft export.
3. **Decision types:** confirm state-only + same-session audit log is acceptable for this release, or authorize a later persistence change (schema/record extension) outside this task.
4. **Filename/label:** confirm `review-<examId>-<roll>.json` and “Export review audit (JSON)” wording.

---

## Recommendation

Implement **Option B — Review Audit JSON**:

- keep the complete-only export gate;
- build a JSON review artifact from the existing `buildJSON` results serializer, wrapped with explicit `exportType`/`artifactKind`/`draft`/`reviewSummary` metadata;
- include the in-memory audit log when present and disclose its session-only nature;
- download via the existing `downloadBlob` helper;
- show success only after the download call, and show a real failure message otherwise.

This is the smallest change that produces a real export, preserves the existing review and result contracts, and cannot be mistaken for a finalized examination result.

**Stage 1 complete. Implementation has not started. Awaiting owner approval of the format, gate behavior, and decision-type limitation.**
