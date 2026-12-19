# Night 06 Baseline and Evidence Reconciliation

## State

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`.
- No Night 06 Git operations.
- Night 04/05 changes remain uncommitted locally.
- Full suite: **102 suites, 0 failed**.
- Night 05 manifest verified; Night 01/Night 03 historical gaps recorded.

## Authoritative result fields traced

- Persisted result: `totalScore`, `maxMarks`, `percentage`, `grade`, `rank`, `percentile`, `status`, `questionScores`, `sectionScores`, `subjectScores`, `reviewItems`, `reviewHistory`, `reads`.
- Review correction rebuilds through `scoreResult`; rank via `rankDefault`/`percentile`.
- Consumers: review route, result detail, results list, analysis view, PDF, XLSX, CSV, JSON.

## Defects found and fixed

- Result detail showed literal `{max}`.
- Review recalculation left `sectionScores`/`subjectScores` stale.
- Question breakdown could not show correct/student answers for corrected results.
- Analysis summary/distribution/ranking included pending-review results.
- PDF class table truncated rolls/names (fixed in Night 05, re-verified).

## Reproduction

Night 06 populated browser run: 2 classes, 20 students, 10 results, correction +5, history 1, rank exact, lock enforced, 2 evidence images. Consumer reconciliation checks: 14/14 true.