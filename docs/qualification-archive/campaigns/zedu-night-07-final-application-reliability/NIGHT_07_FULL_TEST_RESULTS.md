# Night 07 Full Test Results

| Check | Result |
|---|---|
| `npm test` | **102 suites PASS, 0 failed** |
| `npm run check` | PASS: 134 modules, 7 imports, 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; interactions |
| Consumer reconciliation | 14/14 |
| Review correction unit | 22 assertions |
| Consumer consistency unit | 10 assertions |
| Night 05 DB failure | 7 assertions |
| Browser matrix | negative 5, partial 3/6, tie rank 1 |
| Interruption | reload and browser restart persisted |
| PDF graphical | pages 1,2,3,63 rendered; 0 overlaps pages 1–3; headers page1/2 |
| Large PDF | 63 pages; 60/60 rolls; 0 ellipsis |
| XLSX/CSV/JSON | independent match 9 complete expected |
| Performance | 3,000 median 1,591 ms |

## Not qualified

- Human/desktop PDF visual.
- Full 20-scenario scoring matrix.
- Tab/process kill, quota, power loss.
- Real camera/crop generation.
- Physical OMR.