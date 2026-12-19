# Night 11 Storage Reliability Matrix

| Scenario | Method | Result | Claim |
|---|---|---|---|
| Transaction abort | Existing DB-failure suite | Pass | Abort surfaces and rolls back |
| Tab close after Accept | Browser: click then close page | Pre-commit state retained (`open`, total 0, history 0) | Consistent for this interruption |
| Browser restart after commit | Prior browser/persistence evidence + crop restart test | Result and crops persist | Qualified for tested path |
| Multi-store failure | Existing DB-failure suite | Failures surface; no partial history | Qualified for injected failure |
| Backup/restore interruption | Backup/restore suites | Validation/rollback paths covered | Tested failure path only |
| Storage quota exhaustion | Not reproducibly forced | **Not qualified** | No claim |
| Storage unavailable | Not reproducibly forced in browser | **Not qualified** | No claim |
| Hard process kill | Not performed | **Not qualified** | No claim |
| Power loss | Not performed | **Not qualified** | No claim |

## Evidence

- `test-results/tab-close.json`
- `test-results/full-test.log` (104 suites)
- Night 09/10 backup and DB-failure evidence remains referenced, not reconstructed.
- `test-results/crop-lifecycle-browser.json` for browser restart with persistent profile.

## Limits

No speculative persistence architecture was introduced. Quota, storage-disabled and power-loss guarantees remain external/untested.
