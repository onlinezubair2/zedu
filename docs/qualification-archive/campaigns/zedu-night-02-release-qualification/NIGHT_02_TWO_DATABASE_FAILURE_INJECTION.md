# Night 02 Two-Database Failure Injection

## Design

`importBackup` snapshots both provided databases before mutation, restores each, and attempts to roll back every snapshotted database when a later restore fails. IndexedDB cannot make `EvalBeeClone` and `EvalBeeRecords` one atomic transaction, so this is a **best-effort recovery** design.

## Tests

File: `tests/p0-night02-backup-qualification-selftest.js`.

### Injected second-database failure

- Seeded distinct rows in both isolated `fake-indexeddb` databases.
- Injected a one-time error into the second database’s `restore`.
- Verified the error surfaced.
- Verified the first database returned to its exact prior rows via replacement restore of the snapshot.
- Verified the second database returned to its prior rows on the rollback retry.

Result: PASS.

### Injected rollback failure

- Injected restore failures on the second database’s initial attempt and rollback attempt.
- Verified the original error surfaced.
- Verified `error.rollbackErrors` records the failed database and message.
- Verified the error message names the rollback failure instead of reporting successful recovery.

Result: PASS.

## What is guaranteed

- In-process failure during the second restore triggers rollback attempts for all snapshotted databases.
- Rollback failure is attached to the thrown error and is not silently swallowed.

## What is not guaranteed

- Atomicity across the two independent IndexedDB databases.
- Recovery after process crash, power loss, or browser termination during restore.
- Successful rollback when a rollback restore itself fails; the application surfaces that failure but cannot repair it automatically.
- Automatic closing of successful import handles; `importBackup` returns open handles to the caller.

## Classification

`PARTIAL` — rollback behavior is demonstrated in-process; crash recovery and true cross-database atomicity are not available and are not claimed.