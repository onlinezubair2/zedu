# Night 05 Browser Scoring Matrix

## Browser matrix

`tests/browser-matrix.mjs` seeded four results and drove the real review route.

| Scenario | Result |
|---|---|
| Negative marking correction (wrong → correct) | total -1 → **5**, history 1, resolved |
| Partial-credit correction (blank → one of A;C) | total **3/6**, history 1, resolved |
| Rank/tie effect: two students corrected to 5 | tied rank **1**, ranks recomputed |
| Unchanged/open result | remained open |

Evidence: `test-results/browser-matrix.json`.

## Unit matrix (independent expected values)

`tests/p0-night04-review-correction-selftest.js` — 22 assertions:

- wrong→correct, correct→wrong
- unanswered→marked, marked→empty
- negative marking
- partial credit
- multiple corrections/history retention
- invalid input rejected without mutation
- original reads retained
- reviewed answer marker

## Not browser-qualified

- Grade-boundary crossing
- Repeated correction of the same question through UI
- Two questions corrected in one result through UI
- Full/zero-score boundary through UI
- Reopening already-corrected result through UI
- Different question weights through UI
- Analytics consumer after correction

## Classification

Core recalculation and representative browser scenarios: **PASS**. Full requested browser matrix: **PARTIAL**.