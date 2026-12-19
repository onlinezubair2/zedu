# 02 — Aggregation Services and Contracts

New module: `src/services/leadership-dashboard.js`.

Exports:

- `buildLeadershipDashboard({institutionName, classes, students, enrolments, exams, results, filters})`
- `isCountedResult(result)`
- `toLeadershipJson(dashboard)`
- `toLeadershipCsv(dashboard)`
- `buildLeadershipWorkbook(dashboard)`

## Contract

- Pure input/output; no writes, no caching.
- Stable class/exam sorting.
- Empty arrays return zero counts and null averages.
- Filters `classId` / `examId` scope classes, students, exams and results together.
- `completedExams` counts exams with complete results and no pending results, including locked exams.
- Exam `status` remains `complete`, `pending-review`, `locked` or `no-results` for display.
- Attention items carry kind/name/count/href, not pre-localized text.

Independent test: `tests/leadership-dashboard-selftest.js` — 41 assertions.
