# Night 05 Backup and Restore Regression

## Re-run

Existing suites remain green within the 101-suite run:

- `backup-validation-selftest.js`
- `backup-import-reject-selftest.js`
- `p0-night02-backup-qualification-selftest.js`
- `idb-selftest.js`
- `p0-night01-repairs-selftest.js`

## Covered

- current complete backup;
- legacy missing stores preserved;
- current-version missing store rejected;
- explicit empty tables clear;
- one-database backup leaves other DB untouched;
- unknown stores/databases rejected;
- malformed envelope rejected;
- future schema rejected;
- duplicate keys/dangling references/incorrect types rejected;
- second-database failure and rollback failure surfaced;
- replace restore semantics.

## Not covered

- truncated archive/invalid JSON through a backup file loader (no exposed loader);
- large image-heavy backup;
- browser restart/power loss during restore;
- byte checksum/archive signature.

## Classification

**PASS** for tested structural/transactional regression; large/crash/file-archive cases remain **NOT TESTED**.