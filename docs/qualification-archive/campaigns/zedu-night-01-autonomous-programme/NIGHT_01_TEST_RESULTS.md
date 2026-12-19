# Night 01 Test Results

## Baseline

| Check | Result |
|---|---|
| `npm test` | 95 suites PASS, 0 failed |
| `npm run check` | PASS, 133 modules / 7 imports / 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; interactions pass |

## Final

| Check | Result |
|---|---|
| `npm test` | **96 suites PASS, 0 failed** (new regression suite added) |
| `npm run check` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: all render/interaction checks |
| Responsive audit | 72 combinations, 0 horizontal overflow |
| 1,000-student computation probe | score ~117 ms, rank/grade ~13 ms |

## New tests

`tests/p0-night01-repairs-selftest.js`:

- outcome-row stats aggregation (3 assertions around correct/wrong/unanswered)
- backup restore replacement (stale row removed, fresh row preserved)
- 8 assertions total, PASS

## Skipped/disabled

None. No test was deleted, skipped or weakened.

## Failure evidence

No failing test in the final run. Pre-existing Vite chunk-size warning remains; it is not a test failure.

## Commands and artifacts

- `npm test`
- `npm run check`
- `npm run lint`
- `npm run verify`
- `test-results/responsive-audit.json`
- `test-results/final-verify.log`
