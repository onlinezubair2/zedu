# Night 02 Backup Envelope Validation

## Validator

`validateBackupEnvelope(backup)` checks:

- backup is a non-array object;
- `backupVersion` is a positive integer;
- `databases` is a non-array object with at least one entry;
- database names are only `EvalBeeClone` or `EvalBeeRecords`;
- each entry is an object with a positive integer `version`;
- each entry has a non-array `tables` object.

`importBackup` additionally checks, per provided database:

- backup schema is not newer than installed schema;
- every table name is a known store;
- if the backup entry version is current or newer, every current store is present;
- table rows pass key, duplicate-key and declared-reference validation.

## Case results

| Case | Result |
|---|---|
| Current complete backup | PASS — all stores restore |
| Older legacy backup missing later stores | PASS — missing stores preserved |
| Current backup with missing store | PASS — rejected, no mutation |
| Explicitly empty table | PASS — store cleared |
| Unknown table | PASS — rejected, no mutation |
| Unknown database name | PASS — rejected |
| Only one database | PASS — other DB untouched |
| Missing `databases` | PASS — rejected |
| Missing/invalid backupVersion | PASS — rejected |
| Missing database version | PASS — rejected |
| Missing/non-object tables | PASS — rejected |
| Backup newer than installed schema | Rejected by import guard |

## Evidence

- `tests/p0-night02-backup-qualification-selftest.js` (22 assertions)
- `tests/backup-validation-selftest.js` (23 assertions)
- `tests/backup-import-reject-selftest.js` (11 assertions)
- `tests/idb-selftest.js` (14 assertions)

## Limitations

- No byte checksum or digital signature.
- No real browser-generated historical backup fixture.
- Unknown future tables are rejected rather than forward-preserved.