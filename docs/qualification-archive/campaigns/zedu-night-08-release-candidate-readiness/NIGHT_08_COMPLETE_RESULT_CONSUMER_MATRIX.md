# Night 08 Complete Result Consumer Matrix

## Tested examination

2 classes, 20 students, 10 results; one corrected/locked result; one pending-review; negative/partial/ties in matrix fixtures.

## Field matrix (tested corrected result 000101)

| Field | Expected | Consumers | Result |
|---|---|---|---|
| Identity | Ayesha Khan / 000101 | detail, list, exports | PASS |
| Examination | Midterm — Physics & Chemistry | detail, list, PDF | PASS |
| Class | Class 9-A Morning | detail/analysis/exports | PARTIAL (detail class not displayed) |
| Score | 5/100 | detail, list, PDF, CSV/JSON/XLSX | PASS |
| Percentage | 5.00% | all | PASS |
| Grade | F | all | PASS |
| Rank | 3 | detail/list/analysis | PASS |
| Section totals | 5/100, 1 correct, 16 wrong | detail | PASS |
| Subject totals | 5/100, 17 attempted, 3 unanswered | detail | PASS |
| Question answer | A / A / 5 | detail | PASS |
| Review status | Complete | detail/list | PASS |
| Review history | Q1 blank→A, 1 event | detail, DB | PASS |
| Lock status | locked | detail/review | PASS |
| Pending exclusion | 1 pending | analysis/export | PASS |
| Analysis count | 9 | analysis | PASS |
| Mean | 18.33 | analysis/PDF | PASS |
| Median | 0.00 | analysis/PDF | PASS |
| Grade distribution | pending excluded | analysis | PARTIAL not field-compared |
| Question analytics | 20 items | analysis | PARTIAL |
| Locked export field | not in contract | exports | MISSING BY DESIGN |
| Review history export | not in contract | exports | MISSING BY DESIGN |

## Contract notes

- CSV/JSON/XLSX export complete results only by default; pending is excluded.
- Lock/review history are not part of current export contract.
- Missing values are not silently converted to zero by analysis; pending is excluded.

## Classification

`PASS` for 17 tested fields; `PARTIAL` for full every-field matrix/class display/analytics distribution.