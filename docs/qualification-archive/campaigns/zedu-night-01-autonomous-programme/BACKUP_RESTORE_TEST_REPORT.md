# Backup and Restore Test Report

## Existing coverage

- `tests/backup-validation-selftest.js` — valid tables, legacy missing stores, non-array stores, duplicate ids, missing keys, dangling references, custom key paths, null tables.
- `tests/backup-import-reject-selftest.js` — invalid import rejected before mutation; duplicate-id backup rejected; missing `databases` rejected.
- `tests/syllabus-version-selftest.js`, `question-bank-selftest.js`, `teacher-academic-db-selftest.js`, `user-membership-selftest.js`, `generated-exam-transaction-selftest.js` — backup/import round-trips in isolated databases.

## New regression

`tests/p0-night01-repairs-selftest.js`:

- Seeds a stale exam into a fresh isolated `EvalBeeClone`.
- Imports a backup containing a fresh exam.
- Verifies the stale exam is removed and the fresh exam survives.
- Verifies `toCardResult` aggregates persisted `outcome` rows.

Result: PASS, 8 assertions.

## Assessment

- Structural backup validation is strong.
- Restore semantics are now replace-based, which is what a backup restore should mean.
- Rollback uses the same replace semantics.
- Not tested in this programme: very large databases, corrupted binary archives, interrupted writes on physical storage, byte-level archive checksums.

## Verdict

Backup/restore: **PARTIAL PASS** for isolated real-IndexedDB tests; physical/large-scale qualification remains open.
