# Night 09 Full Regression and Performance

## Regression

| Check | Result |
|---|---|
| `npm test` | **102 suites PASS, 0 failed** |
| `npm run check` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS |
| Browser full scoring matrix | 18/18 scenarios |
| Exact grade boundaries | 18/18 |
| Consumer contract | 17/17 tested fields |
| Export verification | JSON/CSV/XLSX 9 complete match; PDF 9/9 rolls/names, 0 ellipsis |
| Backup/DB failure suites | PASS |

## Performance

Night 07 repeated measurements remain the latest comparable dataset:

- 100: median 253 ms
- 300: 323 ms
- 500: 435 ms
- 1,000: 648 ms
- 3,000: median **1,591 ms**, max 1,639 ms

Night 09 did not re-run the list benchmark because no result-list rendering source changed. This is carried evidence, not a new Night 09 measurement.

## Limitations

- No human PDF visual signoff.
- No process-kill/quota/power-loss.
- No production crop/camera lifecycle.
- No Night 09 performance rerun.