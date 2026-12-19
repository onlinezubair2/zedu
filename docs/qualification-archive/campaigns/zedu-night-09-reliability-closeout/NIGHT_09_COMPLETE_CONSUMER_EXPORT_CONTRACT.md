# Night 09 Complete Consumer and Export Contract

## Contract established

- CSV/JSON/XLSX export complete results only by default; pending excluded and reported by caller UI.
- PDF class report includes eligible results and pending count.
- Lock status and review history are not part of current export contract.
- Missing/pending values are distinguished from zero by exclusion or status; analysis excludes pending.

## Tested fields

`test-results/consumer-matrix.json` — 17/17:

Identity, examination, score, max, percentage, grade, rank, section totals, subject totals, question answer/key/marks, review status, review history, result list, analysis eligible count, mean, pending count, locked review.

## Exports

- JSON/CSV/XLSX: 9 complete results match independent expected values.
- PDF text: 9/9 rolls/names, 0 ellipsis.
- Leading zeros and Unicode preserved.
- Tenth result is pending-review and intentionally excluded.

## Intentional differences / gaps

- Class name not shown in result detail.
- Grade distribution and every analytics item field not fully field-compared.
- Lock status/review history excluded by design.
- Result cards not opened in this pass.

## Classification

`PASS` for tested contract fields; `PARTIAL` for exhaustive all-consumer contract.