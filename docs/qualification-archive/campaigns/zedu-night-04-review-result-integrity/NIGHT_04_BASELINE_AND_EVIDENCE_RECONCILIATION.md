# Night 04 Baseline and Evidence Reconciliation

## Repository state

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`.
- No Night 04 Git operations.
- Night 02/03 uncommitted source changes are present and preserved locally.
- Current test suite: **100 suites, 0 failed**.

## Night 03 reproduction

Independently reproduced:
- student-import defect (`_knownClassIds` collision);
- review route result-loading defect;
- lock UI and post-lock result rejection;
- populated 2-class / 20-student / 10-result workflow;
- JSON/CSV agreement for 9 complete results; tenth was pending-review and gated;
- mobile layout and offline shell.

## Evidence discrepancy

Night 03’s manifest was verified at the start, but the Night 03 populated workflow script was later re-used from the Night 03 workspace and overwrote its evidence files. Eleven Night 03 manifest entries no longer match. The current Night 04 copies are valid and self-contained, but the original Night 03 evidence bytes for those entries were not preserved. This is recorded as a process failure, not hidden.

Night 04 subsequently used the Night 03 runner as a starting point; the current Night 04 evidence reflects the new review/lock implementation.

## Current implementation identified

- Review decisions: `ScanReviewView._resolve` → `applyReviewDecision` → `App.saveReviewedResult`.
- Scoring: `scoreResult` with the existing frozen scoring rules.
- Rank/percentile: `rankDefault` + `percentile` across the exam’s results; persisted in one results-store transaction.
- Lock: `EvalBeeClone.lockExam`; guarded in `App.updateResult`/`saveReviewedResult` and store-level `updateResult`/`updateResults`.
- Durable history: `result.reviewHistory[]` and original read/score snapshots in the same result record.
- Images: `sheetImages` and `reviewCrops` loaded by review route; object URLs revoked on destroy.
- Exports: existing reports/CSV/JSON/XLSX/PDF consumers.