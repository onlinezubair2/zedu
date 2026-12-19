# 03 — Leadership Dashboard UI

Route: `/leadership`; nav label “Leadership”.

Sections:

- Institution overview cards: classes, students, exams, completed/pending exams, complete/pending results.
- Examination progress table with links to `/results?examId=...`.
- Class performance table with class links.
- Grade distribution.
- Subject performance from persisted subject totals.
- Academic attention list with links to the relevant class/exam.

UI conventions:

- `t()` for all dashboard labels/messages.
- Existing cards/tables/grid classes.
- Loading, empty and error states.
- Desktop and responsive grid; no decorative charts implying unsupported statistics.
- Print/Save PDF action uses the browser print path.
- Dashboard is read-only; it does not change scores, locks, reviews or records.

Screenshots: `screenshots/dashboard-all.png`, `screenshots/dashboard-filtered.png`.
