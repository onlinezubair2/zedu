# Night 05 Full Test Results

| Check | Result |
|---|---|
| `npm test` | **101 suites PASS, 0 failed** |
| `npm run check` | PASS: 134 modules, 7 imports, 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; interactions |
| Review correction unit suite | 22 assertions PASS |
| Lock/history DB suite | 6 assertions PASS |
| Night 05 DB failure suite | 7 assertions PASS |
| Populated browser export workflow | PASS |
| PDF independent parser | PASS: 9/9 rolls and names, 0 ellipsis |
| XLSX independent reopen | PASS: 9 rows, expected values |
| CSV independent parse | PASS: 9 rows, expected values |
| JSON independent parse | PASS: 9 results, expected values |
| Browser scoring matrix | PARTIAL (negative/partial/rank/tie PASS) |
| Backup regression | PASS for existing structural tests |

## Failures

No automated failures. One real PDF defect was found and repaired: six-digit rolls and names were truncated in the class table. After repair, PDF text extraction has zero ellipsis characters and all expected identities.

## Not qualified

- PDF visual page-break/clipping and desktop reopen.
- Browser full scoring matrix (grade boundary, repeated corrections, etc.).
- Injected crash/process-termination and power-loss recovery.
- Real camera/crop lifecycle.
- Physical OMR.