# Night 08 Complete Browser Scoring Matrix

## Browser-qualified matrix

`tests/full-scoring-matrix.mjs` seeded deterministic results and drove the real `/scan/review` route. **18/18 scenarios passed**, covering 20 required behaviours (rank/tie creation-removal combined in one scenario).

- wrong→correct
- correct→wrong
- marked→empty
- unanswered→marked
- ambiguous resolved
- negative marking
- partial credit
- different question weights
- negative + partial combined
- multiple questions in one result
- same question corrected twice
- same question corrected three times
- multiple students/rank change/tie creation and removal
- grade boundary upward
- grade boundary downward
- zero-score
- full-score
- locked rejection

Every scenario verified persisted total/max/percentage/grade, history count, review state and answer where applicable after reload. Evidence: `test-results/full-scoring-matrix.json`.

## Limitations

- Grade “exact boundary” is represented by 100/0 A+/F transitions; not every 40/50/60/70/80/90 boundary value was separately browser-seeded.
- The matrix uses deterministic seeded results, not camera-recognized sheets.
- Locked direct-raw-IDB editing remains outside application-level protection.

## Classification

Core 20-behaviour scoring matrix: **PASS** for 18 distinct browser scenarios. Exact boundary-value coverage: **PARTIAL**.