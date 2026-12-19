# 07 — Independent Academic Calculation Verification

Fixture: two classes, three students (one duplicate class enrolment), three exams with different max marks, complete and pending results, a locked exam and a zero mark.

## Independently expected

- Classes 2, unique students 3, exams 3.
- Complete results 4; pending 1.
- Completed exams 2 (one locked); pending exams 1.
- Class 9-A average: (80 + 100 + 0) / 3 = 60.
- Class 9-B average: 80.
- Grade counts: A=2, F=1, B=1.
- Physics subject average: 40/50 = 80%.

## Observed

All 41 assertions in `tests/leadership-dashboard-selftest.js` passed, including:
- unique-student deduplication;
- pending exclusion;
- zero and full marks;
- different max marks;
- locked exam counted as completed;
- filters;
- empty data;
- JSON/CSV/XLSX reconciliation.

No parallel scoring engine was created.
