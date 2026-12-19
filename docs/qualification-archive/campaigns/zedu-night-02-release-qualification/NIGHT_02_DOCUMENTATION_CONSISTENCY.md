# Night 02 Documentation Consistency

## Contradiction found and corrected

`src/db/backup.js` still described restore as “writes rows back by key and is idempotent,” while the committed implementation had moved to replacement semantics. The header now states:

- envelope and table validation happen first;
- supplied stores are replaced;
- legacy backups preserve stores introduced after their schema version;
- cross-database rollback is best-effort because two IndexedDB databases are not atomic.

## Other reviewed statements

- `tests/backup-validation-selftest.js` “legacy backup missing new stores is valid” remains correct at the table-validation layer.
- `Database.restore` default remains merge-compatible (`replace=false`), while backup import explicitly requests replace. This is documented and tested.
- `PROGRESS.md`, `README.md`, `DECISIONS.md` and `docs/limitations.md` describe replacement restore; they were updated for the legacy-preservation nuance? The Night 01 wording remains true for current backups but does not claim legacy-store preservation. No contradictory production claim was found.
- Night 01 backup report says “restore now replaces store contents”; that remains true for supplied stores. The Night 02 amendment adds that absent legacy stores are preserved.

## Remaining documentation risk

The Night 01 evidence reports are historical snapshots. Night 02 adds an amendment; it does not rewrite historical results. Release documentation must reference both the replacement semantics and the legacy-preservation rule.

## Classification

`PASS` for the corrected source header and reviewed tests; historical report wording is clarified by this amendment.