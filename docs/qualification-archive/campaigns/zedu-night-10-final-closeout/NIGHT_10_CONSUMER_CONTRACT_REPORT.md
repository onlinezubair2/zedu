# Night 10 Consumer Contract Report

## Tested

- 18 exact grade-boundary cases: 18/18.
- Full scoring matrix: 18/18.
- Tested result consumer fields: 17/17.
- JSON/CSV/XLSX matched all 9 complete expected results.
- PDF text contained 9/9 roll numbers and names with zero ellipsis.
- Student answer, correct answer, section/subject totals and max marks are displayed.
- Result detail now includes examination and class metadata where available; the latest populated workflow displays `Class 9-A Morning`.
- Current evidence was regenerated into the Night 10 workspace after correcting the inherited output path.

## Remaining gaps

- Class display is verified in the populated workflow but is not part of the 17-field assertion matrix.
- Grade distribution/counts are not checked by the consumer matrix.
- Export contract for locked status and review history is undecided.
- Result cards were not independently opened and verified.
- PDF visual approval remains pending.

## Decision

Core scoring and tested consumer fields are qualified. Export/UI coverage is not fully exhaustive.
