# Night 05 Database Failure Recovery

## Tested

`tests/p0-night05-db-failure-selftest.js` — 7 assertions PASS:

- A bulk `updateResults` write containing an invalid record is rejected.
- The failed transaction leaves both pre-existing results unchanged.
- Lock transition rejects a later single-result write.
- Locked persisted value remains unchanged.

Existing Night 02/04 tests cover:

- one/two-database restore rollback on injected restore failure;
- rollback failure surfaced as `rollbackErrors`;
- lock-guarded single/bulk updates;
- review history round-trip.

## Consistency boundary

- Corrected result and `reviewHistory` are the same result record; a review save writes them together.
- Rank changes for all results are written in one `results` store transaction.
- Images/crops live in separate stores and are not part of the review write transaction. No cross-store atomicity is claimed.

## Not tested

- Thrown exception during result calculation before persistence (service is pure; no partial write).
- Browser tab closure/process kill during write.
- Browser restart after a partially committed operation.
- OS/power loss.
- Forced failure inside rank computation.
- Backup creation interruption.

## Classification

**PARTIAL PASS**: transaction failure/lock atomicity is demonstrated for result writes; crash/restart and power-loss guarantees are not.