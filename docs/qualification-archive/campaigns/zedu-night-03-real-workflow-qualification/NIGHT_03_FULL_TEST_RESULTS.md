# Night 03 Full Test Results

## Baseline

- 97 suites, 0 failed (Night 02).
- Night 02 integrity verified.

## Final

| Check | Result |
|---|---|
| `npm test` | **98 suites PASS, 0 failed** |
| `npm run check` | PASS: 133 modules, 7 imports, 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; exam/theme/sheets interactions |
| Populated UI workflow | PARTIAL PASS: 2 classes, 20 students, exam, 10 results, review, lock, exports |
| Mobile review | PASS layout at 360/375/390; full workflow partial |
| Cold offline | PASS shell/read routes; writes not tested |
| Large result list | PASS 100–1,000 rows; 3,000 not tested |

## New tests

- `tests/p0-night03-workflow-repairs-selftest.js` — review route result loading; lockExam persistence.
- Night 02 backup qualification remains in the suite.

## Failures

None in automated suites. Populated workflow repaired two real defects:
1. import-view `_knownClassIds` method/property collision;
2. `/scan/review?resultId=` did not load a persisted result.

## Not qualified

- Review score recalculation after correction.
- Original scan/crop display.
- Independent PDF text verification and desktop reopen.
- Crash/power-loss backup recovery.
- Offline writes/service-worker update.
- 3,000-student performance.