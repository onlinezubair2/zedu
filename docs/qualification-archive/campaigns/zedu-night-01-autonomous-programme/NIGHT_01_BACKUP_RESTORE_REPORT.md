# Night 01 Backup and Restore Report

## What was tested

- Malformed tables, missing keys, duplicate keys and dangling references rejected.
- Invalid backup rejected before any mutation.
- Isolated real-IndexedDB export/import round trips in existing suites.
- New regression: restore into a non-empty database replaces stale rows.
- Rollback path uses replace semantics.

## Results

| Test | Result |
|---|---|
| Backup validation suite | PASS |
| Import-reject suite | PASS |
| Restore replacement regression | PASS |
| Backup round-trip suites | PASS |

## Not tested

- Large databases (images dominate size).
- Corrupted binary/zip archives.
- Interrupted physical writes.
- Byte-checksum verification.
- Live user browser data (deliberately not touched).

## Verdict

**PARTIAL PASS**: restore correctness improved and regression-tested; large/corrupt/physical scenarios remain open.

## Night 02 amendment (18/12/26)

The replacement restore path was further qualified. Current-version backups now require every current store; older legacy backups preserve stores that did not exist in their schema version; unknown stores and malformed envelopes are rejected. Two-database rollback is tested with injected failure; rollback failure is surfaced via rror.rollbackErrors. Evidence: D:\REA cloned apps\spikes\zedu-night-02-release-qualification\NIGHT_02_LEGACY_BACKUP_COMPATIBILITY.md, NIGHT_02_TWO_DATABASE_FAILURE_INJECTION.md, NIGHT_02_BACKUP_ENVELOPE_VALIDATION.md. Classification remains PARTIAL for large/corrupt/crash-scale recovery.