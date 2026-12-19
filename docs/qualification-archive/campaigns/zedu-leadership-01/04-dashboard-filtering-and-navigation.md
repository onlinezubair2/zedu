# 04 — Dashboard Filtering and Navigation

## Filters

- **Class filter:** scopes classes, students, exams, results and all dependent figures.
- **Exam filter:** scopes the examination/result population; class list remains the local class catalogue.
- **Clear filters:** restores the complete view.
- Initial URL supports `?classId=...` and `?examId=...`.
- Exam options are limited to the selected class; changing class clears an incompatible exam.

## Verified

Class A filter produced: 1 class, 2 students, 2 exams, 1 complete result, 1 pending result, 1 pending exam, 0 completed exams.
JSON export matched those figures exactly.

## Navigation

Exam/class/attention links route to existing results, class and exam views. No new record mutation is introduced.

## Limitation

The select still lists all class names as options while data is filtered; counts, tables and exports are correctly scoped. Filter state is not written back to the URL on every change.
