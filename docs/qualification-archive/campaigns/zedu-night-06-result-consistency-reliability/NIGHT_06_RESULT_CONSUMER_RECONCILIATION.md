# Night 06 Result Consumer Reconciliation

## Fixture

Populated browser run: 2 classes, 20 students, 10 results, one corrected/locked result, one pending-review result. Expected map saved in `test-results/expected-results.json`; consumer text in `test-results/consumer-evidence.json`; checks in `test-results/consumer-reconciliation.json`.

## Repairs

- Result detail label `{max}` literal replaced with `Maximum marks` and value.
- Review recalculation now updates `sectionScores` and `subjectScores`.
- Question rows expose `correctAnswer` and `studentAnswer`.
- Analysis `summaryStats`, `scoreDistribution` and ranking exclude `pending-review` while still accepting legacy records with no status.

## Reconciliation after correction (roll 000101)

| Consumer | Expected | Observed | Result |
|---|---|---|---|
| Result detail name/roll | Ayesha Khan / 000101 | same | PASS |
| Marks | 5 / 100 | 5 / 100 | PASS |
| Percentage | 5.00% | 5.00% | PASS |
| Grade | F | F | PASS |
| Rank | 3 | #3 | PASS |
| Section total | 5, max 100, 1 correct/16 wrong | same | PASS |
| Subject total | 5, max 100, 17 attempted/3 unanswered | same | PASS |
| Question 1 correct/student answer | A / A | A / A | PASS |
| Results list | 000101, 5/100 | same | PASS |
| Analysis eligible count | 9 | 9 | PASS |
| Analysis mean | 18.33 | 18.33 | PASS |
| Analysis ranking | excludes 000102 pending | excludes pending | PASS |
| Review after lock | all resolved | all resolved | PASS |
| CSV/JSON/XLSX/PDF | expected 9 complete | match | PASS/PARTIAL PDF visual |

## Remaining consumer gaps

- PDF visual page breaks/clipping not inspected graphically.
- Analytics item-level values and result detail were not compared field-by-field beyond the checks above.
- Result cards/summary not explicitly opened in this run.
- Lock flag is not exported.

## Classification

Core result consumers: **PASS for tested fields**. Full every-consumer field matrix: **PARTIAL**.