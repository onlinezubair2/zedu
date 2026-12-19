# 07 — Migration Compatibility

## Existing evidence

- Existing `student-migration-selftest`, `idb-selftest`, schema-drift and backup validation suites pass in the 104-suite regression.
- Migrations are additive; current databases are EvalBeeClone v5 and EvalBeeRecords v6.
- Backup import rejects a backup schema newer than the installed database version.
- Legacy backup import preserves stores absent from the backup (`preserveMissing`).

## Not independently tested in this campaign

- Every supported legacy schema version from v1–v6.
- Malformed individual records beyond key/duplicate/reference validation.
- Mixed-version backup content.
- Migration under interruption.

## Classification

**IMPLEMENTED — NOT FULLY VERIFIED**. No production migration change was made.
