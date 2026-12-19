# Night 05 Historical Evidence Preservation

Night 05 wrote only into its own workspace and did not modify previous milestone directories.

## Inventory result

| Workspace | Manifest | Entries | State |
|---|---|---|---|
| Night 01 | NIGHT_01_INTEGRITY_MANIFEST.json | 45 | 2 modified reports |
| Night 02 | NIGHT_02_INTEGRITY_MANIFEST.json | 11 | all match |
| Night 03 | NIGHT_03_INTEGRITY_MANIFEST.json | 37 | 11 overwritten/modified artifacts |
| Night 04 | NIGHT_04_INTEGRITY_MANIFEST.json | 34 | all match |

Full inventory: `historical/historical-inventory.json`.

## Unrecoverable history

- Night 01: `NIGHT_01_BACKUP_RESTORE_REPORT.md` and `NIGHT_01_RELEASE_CANDIDATE_ASSESSMENT.md` were amended after their manifest was frozen. The original bytes are not available.
- Night 03: five screenshots, four export files, populated-workflow JSON, and the workflow runner were overwritten when the runner was reused in place. The original bytes are not available. This was recorded in Night 04.

Night 05 does not reconstruct those files or present current bytes as original. It preserves current bytes as-is and records the discrepancy.

## Rule adopted

Every Night 05 runner writes only to `zedu-night-05-data-integrity-export-qualification/`; no previous milestone path is an output destination.