# 01 — Persistence Architecture and Risk Map

## Stores

- `EvalBeeClone`: settings, exams, key sets, results, sheet images, review crops, exam types, questions, generations, artifacts.
- `EvalBeeRecords`: teacher, sessions, subjects, templates, classes, students, enrolments, cross-database links, institutions, assignments, users, memberships, syllabi.

## Relationships

- Results reference exams and identity snapshots.
- Review items/history and sheet images are inside `EvalBeeClone`.
- Students/classes/enrolments are in `EvalBeeRecords`.
- `links` in Records map a result id to a student id (`link:student:<resultId>`).
- No cross-database foreign key or shared transaction exists.

## Transaction boundaries

| Operation | DB(s) | Boundary | Failure exposure | Protection |
|---|---|---|---|---|
| Class creation | Records | One store transaction | Absent or committed | Per-store transaction |
| Student/enrolment | Records | Separate store writes | Student without enrolment possible | Reconcile/idempotent imports |
| Exam creation | Clone | One store transaction | Absent or committed | Per-store transaction |
| Result persistence | Clone | One store transaction | Absent or committed | Unique roll/exam index |
| Review correction | Clone | Result update transaction | Absent or committed | Lock guard; history in result |
| Reconcile link | Records + Clone | Two independent DBs | Link/result can diverge | Pending state + reconcile on open |
| Backup creation | Both | Per-store reads, non-atomic snapshot | Cross-store skew possible | Envelope/table validation |
| Backup restore | Both | Per-store restore writes; best-effort rollback | Partial DB/store state | Pre-snapshot + rollback |
| Generated exam save | Clone | One multi-store transaction | Atomic within Clone | Single IDB transaction |

## Guarantee statement

IndexedDB cannot atomically commit two databases. Cross-database operations are **eventually consistent with compensation/reconcile**, not atomic. Restore snapshots and rolls back on thrown errors, but a browser kill during restore can leave a partially restored database; no power-loss/atomicity claim is made.
