# Night 04 Full Test Results

| Check | Result |
|---|---|
| `npm test` | **100 suites PASS, 0 failed** |
| `npm run check` | PASS: 134 modules, 7 imports, 7 deps |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm run verify` | PASS: 13 routes, 0 errors; interactions pass |
| Review correction unit suite | 22 assertions PASS |
| Lock/history DB suite | 6 assertions PASS |
| Populated browser workflow | PASS for review→recalc→history→image→lock→reload→export |
| Mobile review with images | PASS layout at 360/375/390 |
| Export consistency | JSON/CSV match for 9 complete results |
| Cold offline | Night 03 shell/read evidence retained; not re-run |
| Large list | Night 03 evidence retained; not re-run |

## New suites

- `tests/p0-night04-review-correction-selftest.js`
- `tests/p0-night04-lock-selftest.js`

## Failures

No automated failure. The Night 03 manifest discrepancy is recorded separately. Browser review correction changed total by +5, appended one durable history event, and rank recomputation matched an independently computed competition rank.

## Not qualified

- Browser matrix for negative marking/partial credit/multiple corrections.
- PDF textual values/page breaks and desktop reopen.
- Injected DB failure/crash recovery.
- Real camera image evidence.
- Physical OMR.