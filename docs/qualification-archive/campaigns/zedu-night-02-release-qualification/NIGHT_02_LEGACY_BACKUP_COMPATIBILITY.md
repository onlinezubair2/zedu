# Night 02 Legacy Backup Compatibility

## Intended behavior

A database backup entry carries its schema `version`. The current installed versions are `EvalBeeClone` v5 and `EvalBeeRecords` v6.

- **Current-version backup:** must contain every current store for that database, including explicit empty arrays.
- **Older/legacy backup:** stores introduced after the backup’s version may be absent; those absent stores are preserved in the destination database, not cleared.
- **Truncated current backup:** a backup whose version equals the installed version but omits a current store is rejected before mutation.
- **Empty store:** an explicitly present empty array clears that store.
- **Unknown store:** an unrecognized store name is rejected.
- **One-database backup:** the omitted database is not opened or modified.
- **Malformed envelope:** missing/invalid backupVersion, databases, database version, tables, or unknown database names are rejected.

## Evidence

`tests/p0-night02-backup-qualification-selftest.js`:

| Case | Result |
|---|---|
| Legacy v3 clone backup with only `exams` | PASS — stale exam replaced, newer `questions` store preserved |
| Current v5 clone backup missing stores | PASS — rejected with `missing store in current-version backup`; existing data untouched |
| Explicit empty `exams` table | PASS — store cleared |
| Unknown store in otherwise complete backup | PASS — rejected; existing data untouched |
| One-database Records backup | PASS — Records replaced, Clone untouched |
| Malformed envelope variants | PASS — rejected by `validateBackupEnvelope` |
| Existing backup validation/rejection suites | PASS |

## Distinction rule

`entry.version >= installed version` means “current schema”: missing stores are truncation/defect and reject.
`entry.version < installed version` means “legacy”: missing stores are preserved.
A backup newer than the installed schema is rejected rather than partially restored.

## Limitations

- There is no byte-level archive checksum.
- There is no historical backup fixture from a real earlier browser database; compatibility is tested with synthetic legacy table sets.
- Large/corrupt archives remain outside this test.