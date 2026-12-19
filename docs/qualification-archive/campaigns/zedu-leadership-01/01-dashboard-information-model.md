# 01 — Dashboard Information Model

| Dashboard field | Source | Rule |
|---|---|---|
| Institution name | `institutions` | First/only local institution if exactly one; otherwise “Local institution” |
| Classes | `records.classes` | One row per class |
| Students | `records.students` + enrolments | Unique student id; class from student.classId, enrolment fallback |
| Examinations | `store.exams` | One row per exam |
| Complete result | exam results | Status not pending/failed and no unresolved review items |
| Pending result | exam results | Explicit pending status or unresolved review item |
| Completed exam | exam results | At least one complete result and no pending results; lock is separate |
| Class average | complete results | Mean of result percentages; null when no complete results |
| Grade distribution | complete results | Counts by persisted grade |
| Subject average | complete `subjectScores` | Sum score / sum max; null if max is zero |
| Academic attention | derived | Pending exams, no-result exams, classes with no complete results |

## Integrity constraints

- Pending results are excluded from averages/distributions.
- Different exams are not averaged as raw marks; percentages are used and exam max marks remain visible in the exam table.
- Unique student ids prevent duplicate counting across enrolments.
- No underperformance flag is produced without an explicit benchmark.
- No department/programme field is invented.
