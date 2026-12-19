# Night 04 Cross-Screen and Export Consistency

## Why 9 of 10

The tenth result remained `pending-review` after the post-lock correction attempt was rejected. Existing export gating excludes non-complete results by default. Therefore CSV/JSON/XLSX contain the 9 complete results. This is deliberate gating, not silent loss.

## Checks

- JSON results: 9
- CSV rows: 9
- Roll order: identical
- Score, percentage, grade and status: matched JSON ↔ CSV
- Leading-zero rolls: preserved
- Unicode names: preserved
- XLSX: opens with ExcelJS; 9 data rows plus header
- PDF: valid structure, 11 pages

Evidence:
- `test-results/export-consistency.json`
- `test-results/populated-workflow.json`
- `evidence/results.{csv,json,xlsx,pdf}`

## Not verified

- PDF text values/page breaks after correction.
- Result detail vs review screen side-by-side after correction.
- Class-results PDF content reconciliation.
- Ranking/analytics consumer values after correction beyond persisted rank check.
- Desktop Excel/PDF reopen.

## Classification

**PARTIAL PASS**: CSV/JSON/XLSX structure and values are consistent for the exported complete population; PDF textual verification and all consumer screens remain open.