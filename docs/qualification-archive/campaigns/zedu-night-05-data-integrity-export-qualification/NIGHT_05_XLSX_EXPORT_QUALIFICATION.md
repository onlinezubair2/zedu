# Night 05 XLSX Export Qualification

Independent reader: ExcelJS.

## Results

- Workbook reopens without corruption.
- One worksheet; 9 data rows plus header.
- Headers: `roll,name,correct,wrong,unanswered,total,percent,grade,rank,percentile,status`.
- All 9 complete expected results present exactly once.
- Roll, total, percentage and grade match expected for every row.
- Leading-zero rolls preserved as text (`000104`, etc.).
- Unicode names preserved (`José`, `Álvarez`, `Siobhán`).
- Numeric totals/percent/rank stored as numbers.
- No blank/duplicate rows in the tested set.

## Not tested

- Excel/Calc desktop reopen.
- Formula cells (none expected in this export).
- Very large workbook formatting.
- Hidden columns/styles.

## Classification

XLSX content and independent reopen: **PASS**. Desktop application qualification: **NOT TESTED**.