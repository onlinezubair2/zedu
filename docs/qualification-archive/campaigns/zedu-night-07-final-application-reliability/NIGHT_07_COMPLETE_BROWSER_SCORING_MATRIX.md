# Night 07 Complete Browser Scoring Matrix

## Browser-tested

| Scenario | Observed |
|---|---|
| Negative marking wrong→correct | 5 |
| Partial credit blank→A on A;C | 3/6 |
| Rank/tie after correction | tie rank 1 |
| Multiple students corrected (two to 5) | tie rank recomputed |
| Locked result rejection | item remained open |
| Review history | one event per accepted correction |

Evidence: `test-results/browser-matrix.json`, `test-results/populated-workflow.json`, Night 06 matrix.

## Unit-tested independently

22 assertions cover wrong↔correct, blank↔marked, negative, partial, invalid input, multiple corrections and history retention.

## Not browser-tested

- Grade boundary up/down/exact.
- Zero/full score through UI.
- Same question corrected twice/three times through UI.
- Multiple questions corrected in one result through UI.
- Different question weights through UI.
- Combined negative + partial through UI.
- Aggregate grade distribution after correction.
- Locked direct-service bypass edge cases beyond store guard.

## Classification

Representative browser scoring and rank/tie: **PASS**. Complete requested browser matrix: **PARTIAL**.