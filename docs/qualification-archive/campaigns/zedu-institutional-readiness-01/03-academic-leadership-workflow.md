# 03 — Academic Leadership Workflow

## Finding: leadership workflow is not implemented as a product surface

The repository contains authorization helpers for roles `teacher`, `hod` and `principal`, plus users, memberships, institutions and teaching assignments. It does **not** contain:

- an HOD/principal dashboard route;
- an institution-wide examination or results overview;
- cross-class/cross-subject comparison;
- consolidated leadership reports or exports;
- staff/class assignment administration UI;
- an audit/exception view.

The only route presenting institution/assignment data is the teacher profile, which is a personal setup screen, not leadership oversight.

## Operational questions

1. Identify academic groups — teacher/class lists exist; no leadership group overview.
2. Examinations conducted — visible only by navigating exams/results.
3. Completed/incomplete/pending — visible per exam/result, not institution-wide.
4. Class-level performance — teacher class views exist; no leadership aggregate.
5. Compare subjects — not supported as a leadership workflow.
6. Weak areas — no leadership report.
7. Grade distributions — available in analysis/JSON/PDF, not consolidated.
8. Ranking/ties — per exam only.
9. Consolidated reports — not implemented.
10. Distinguish pending — established exclusion rules exist, but no leadership population view.
11. Missing information — no exception dashboard.
12. Wrong exam lock risk — lock is explicit and protected, but no leadership confirmation workflow.

## Integrity conclusion

No misleading leadership averages are produced because the leadership reporting feature does not exist. If built, reports must carry exam/max/section/class/population metadata and exclude pending results.

**HOD/Principal conclusion: NOT QUALIFIED / NOT IMPLEMENTED.**
