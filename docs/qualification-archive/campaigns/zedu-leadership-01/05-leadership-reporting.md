# 05 — Leadership Reporting

## Implemented

- JSON export of the complete filtered dashboard.
- CSV class summary with institution, counts, average and incomplete status.
- XLSX workbook with Overview, Examinations, Classes and Grades sheets.
- Print/Save PDF of the dashboard through the browser print path.

## Verified

- JSON for the Class A filter contained exactly one class, two students, two exams, one complete result and one pending result.
- XLSX and CSV downloads generated.
- Dashboard PDF generated from the actual route (148,915 bytes in the browser test).
- Values are derived from the same aggregation object as the screen.

## Integrity

- Pending results are excluded from averages/distribution and visibly counted as pending.
- Exam max marks and status are present in the exam sheet/table.
- No cross-institution or incompatible exam normalization is implied.

## Limits

CSV is a class summary, not a row-level result export. Human inspection of the printed dashboard is pending.
