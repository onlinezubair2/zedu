# Night 03 Export Reopen Verification

## Exports

Generated from the populated `/results?examId=…` UI:

- `evidence/results.pdf` — 11 pages.
- `evidence/results.xlsx` — 9 data rows plus header.
- `evidence/results.csv` — 9 complete rows plus header.
- `evidence/results.json` — 9 complete results.

## Independent checks

- JSON and CSV roll order match exactly.
- Scores, percentages, grades and status match between JSON and CSV for all 9 complete results.
- Leading-zero rolls are preserved (`000101`, `000104`, etc.).
- Accented/Unicode names are preserved (e.g. José, Álvarez, Siobhán).
- XLSX opens with ExcelJS; header includes `roll,name,correct,wrong,unanswered,total,percent,grade,rank,percentile,status`; 9 data rows.
- PDF has a valid `%PDF` structure and 11 page objects.

## Not qualified

- PDF text/value extraction and visual clipping/page-break inspection were not performed.
- XLSX values were inspected structurally but not compared field-by-field to the independent expected map.
- No desktop Excel/PDF application reopen was performed.
- Records intentionally gated as pending were excluded from CSV/JSON; that gating is correct for export but means exports contain 9 of 10 results.

## Classification

**PARTIAL PASS**: formats generate and reopen with independent parsers; full visual/desktop and field-by-field PDF qualification remains open.