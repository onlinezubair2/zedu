# 06 — Backup and Restore Qualification

## Verified in isolated fixture

- Envelope validation passes on the generated backup.
- Backup includes both databases, all 10 clone stores and 13 record stores.
- Results include review history, locked exam state and metadata.
- A sheet image and its result reference are included.
- Restore to the same isolated profile completed in ~106–128 ms.
- Post-restore counts matched the captured backup counts (79 seeded demo students and 611 enrolments plus fixtures).
- Result review history remained present; locked state remained true; pending-review status remained pending.
- Malformed backup (null result key) rejected with one problem and no data mutation.

## Failure restore

- Injected failure on the second database: restore threw; pre-snapshots restored; clone result count returned from 3 to 3; no rollback errors.
- The original implementation uses per-store writes, not a single transaction. Thrown errors are compensated; a kill during restore can leave partial state.

## Not qualified

- Truncated file / invalid JSON file ingestion.
- Unsupported schema version, legacy backup versions.
- Conflicting identifiers with an existing destination.
- Missing attachments and invalid relationships beyond the table validator.
- Interrupted restore at each store boundary.
- Repeated restore and post-restore normal UI workflows.

## Classification

**IMPLEMENTED — NOT FULLY VERIFIED** for the full backup lifecycle; restore-in-tested-fixture and thrown-failure rollback are **VERIFIED**.
