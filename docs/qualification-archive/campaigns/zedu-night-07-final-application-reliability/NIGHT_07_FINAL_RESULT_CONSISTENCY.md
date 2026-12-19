# Night 07 Final Result Consistency

## Same corrected/locked examination

Night 07 populated run: 2 classes, 20 students, 10 results, correction +5, history 1, locked, rank recomputed.

## Consumer checks

`test-results/consumer-reconciliation.json`: 14/14 true.

- Result detail: name, roll, 5/100, 5.00%, F, rank #3, maximum marks 100.
- Section totals: 5/100, 1 correct, 16 wrong.
- Subject totals: 5/100, 17 attempted, 3 unanswered.
- Question 1: correct A, student A, marks 5.
- Results list: 000101, 5/100.
- Analysis: 9 eligible, mean 18.33, pending excluded.
- Review after lock: all items resolved.
- CSV/JSON/XLSX/PDF: match 9 complete expected results; PDF text complete.

## Defects repaired in Night 06/07

- `{max}` literal in result detail.
- Stale section/subject totals after review.
- Missing correct/student answer display.
- Pending results included in analysis statistics/ranking.
- PDF truncation; PDF table/topic overlap; table header repetition.

## Remaining gaps

- Human/desktop PDF visual sign-off.
- Every analytics item field and result card/summary field not compared.
- Lock status not exported.
- Pending result remains intentionally excluded from exports.

## Classification

Core final-result consistency: **PASS**. Exhaustive every-field/all-consumer matrix: **PARTIAL**.