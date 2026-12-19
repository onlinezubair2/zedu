# Night 02 Backup and Restore Report

## Status

`PARTIAL PASS` — structural/legacy handling and in-process rollback are demonstrated; large/corrupt/crash-scale recovery is not.

## What changed

- Added `validateBackupEnvelope`.
- Current-version backups must contain every current store.
- Legacy backups (`entry.version < installed version`) preserve missing newer stores.
- Unknown stores, unknown databases, newer schemas, missing versions and malformed envelopes are rejected.
- Explicit empty tables clear stores.
- One-database backups leave the other database untouched.
- Rollback failures are attached to the thrown error as `rollbackErrors`.

## Test evidence

- `tests/p0-night02-backup-qualification-selftest.js` — 22 assertions PASS.
- `tests/backup-validation-selftest.js` — 23 assertions PASS.
- `tests/backup-import-reject-selftest.js` — 11 assertions PASS.
- `tests/idb-selftest.js` — 14 assertions PASS.
- Full suite — 97 suites, 0 failed.

## Not tested

- Large image-heavy backup/restore.
- Corrupted binary/archive, truncated JSON beyond envelope shape.
- Browser crash/power loss during restore.
- Real historical browser-generated backup.
- Byte checksum/signature.
- Live user database (deliberately untouched).

## Recovery guarantee

Best-effort only. Two IndexedDB databases cannot be one atomic transaction. If rollback itself fails, the error records the failed database and message, but automatic repair is not claimed.