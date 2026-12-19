# Night 06 Full Test Results

| Check | Result |
|---|---|
| `npm test` | **102 suites PASS, 0 failed** |
| `npm run check` | PASS: 134 modules, 7 imports, 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; interactions |
| Consumer reconciliation | 14/14 checks PASS |
| Review correction unit suite | 22 assertions PASS |
| Consumer consistency unit suite | 10 assertions PASS |
| Night 05 DB failure suite | 7 assertions PASS |
| Night 06 browser matrix | negative/partial/rank/tie PASS |
| Interruption test | reload/restart persistence PASS |
| PDF text/geometry | 11 pages, 9/9 rolls/names, 0 ellipsis, 0 out-of-bounds |
| XLSX/CSV/JSON | independent parsers match expected 9 complete results |
| Performance | 100–3,000 rows render, no errors |

## Not qualified

- PDF graphical page rendering/visual clipping and desktop reopen.
- Multi-page table header repetition/large PDF (not completed).
- Browser crash/process kill/power-loss.
- Full 20-scenario browser matrix (grade boundaries, repeated/multiple corrections, weights).
- Real camera/crop generation.
- Physical OMR.