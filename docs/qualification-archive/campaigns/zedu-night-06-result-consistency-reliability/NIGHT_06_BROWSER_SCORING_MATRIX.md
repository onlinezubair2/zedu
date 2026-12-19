# Night 06 Browser Scoring Matrix

## Browser-tested

`tests/browser-matrix.mjs` — Night 06 isolated run:

| Scenario | Expected | Observed |
|---|---|---|
| Negative marking, wrong→correct | 5 | 5 |
| Partial credit, blank→A on A;C | 3/6 | 3/6 |
| Rank change/tie: two corrected results at 5 | tie rank 1 | rank 1 |
| Unchanged pending item | remains open | open |
| Review history after each correction | 1 event | 1 event |

Evidence: `test-results/browser-matrix.json`.

## Unit-tested (independent expected values)

22 assertions in Night 04 suite cover wrong↔correct, blank↔marked, negative, partial, multiple corrections, history retention and invalid input.

## Not browser-qualified

- Grade boundary up/down
- Repeated correction of same question through UI
- Two questions corrected in one result through UI
- Zero/full marks through UI
- Different question weights through UI
- Analytics dependent values after correction
- Pending result exclusion already verified in consumer reconciliation

## Classification

Representative browser scoring: **PASS**. Full requested 20-scenario browser matrix: **PARTIAL**.