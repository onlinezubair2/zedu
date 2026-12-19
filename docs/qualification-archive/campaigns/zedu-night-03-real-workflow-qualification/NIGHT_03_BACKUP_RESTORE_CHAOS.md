# Night 03 Backup and Restore Chaos

Night 02 established envelope, legacy, one-database and in-process rollback behavior. Night 03 did not repeat those; it reran the full suite and reviewed the boundaries.

## PASS — executable evidence

- Current complete backup structure validation.
- Legacy backup missing newer stores preserves those stores.
- Current-version missing store rejected without mutation.
- Explicit empty table clears the store.
- Unknown store and unknown database rejected.
- One-database backup leaves the other untouched.
- Second-database in-process failure rolls back both databases.
- Rollback failure is attached to the thrown error as `rollbackErrors`.
- Full suite: 98 suites, 0 failed.

## PARTIAL / NOT TESTED

| Case | Status | Reason |
|---|---|---|
| Valid large backup | NOT TESTED | no large image-heavy backup executed |
| Truncated JSON/archive | NOT TESTED | no backup file loader/CLI path exposed in app |
| Invalid JSON | NOT TESTED | parser boundary not exercised in UI |
| Invalid archive structure | PARTIAL | envelope/table structure tested in memory |
| Missing database | PASS | one-database path tested |
| Duplicate keys / dangling refs | PASS | existing backup suites |
| Incorrect table types | PASS | validation suite |
| Unsupported future schema | PASS | newer-schema guard |
| Interrupted restore at multiple points | PARTIAL | JS exceptions injected; no process kill |
| Failure while replacing first/second DB | PASS | two-DB failure injection |
| Failure during rollback | PASS | surfaced |
| Browser reload/process interruption | NOT TESTED | no durable crash simulation |
| Power loss | NOT TESTED | not reproducible here |

## Recovery claim

In-process rollback is demonstrated. Crash safety, true two-database atomicity, and power-loss recovery are **not** claimed. IndexedDB cannot make two independent databases one atomic transaction.