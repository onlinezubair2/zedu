# Night 08 Full Regression and Performance

## Regression

| Check | Result |
|---|---|
| `npm test` | **102 suites PASS, 0 failed** |
| `npm run check` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, interactions |
| Consumer matrix | 17/17 tested fields |
| Export verification | JSON/CSV/XLSX 9 complete match; PDF 9/9 rolls/names, 0 ellipsis |
| Backup/DB failure suites | PASS |

## Performance

Night 07 repeated measurements at 1366×900:

- 100: median 253 ms
- 300: 323 ms
- 500: 435 ms
- 1,000: 648 ms
- 3,000: median **1,591 ms**, max 1,639 ms

Night 08 did not re-run the performance matrix because no relevant list-rendering source changed. The Night 07 evidence is retained, not presented as a new Night 08 measurement.

## Not qualified

- Full 20-scenario scoring matrix
- Human PDF visual/desktop reopen
- Process-kill/quota/power-loss
- Real camera/crop generation
- Physical OMR