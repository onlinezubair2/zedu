# Night 02 Release Qualification Assessment

## Decision

`SUBSTANTIAL VALIDATION PROGRESS — GAPS REMAIN`

## Advanced

- Backup envelope validation added: current vs legacy schema, missing/empty/unknown tables, one-database backups.
- Legacy backups preserve stores introduced after their schema version; current-version truncation is rejected.
- In-process cross-database failure injection demonstrates rollback of both databases.
- Rollback failure is surfaced on the thrown error instead of being silently swallowed.
- Tests: full suite 97 suites, 0 failed; check/lint pass.

## Partial

- Two-database recovery is best-effort, not atomic. Crash/power-loss and rollback-failure recovery are not guaranteed.
- Backup/restore scale and corrupted archive testing remain open.
- Night 01 result-card repair remains valid; canonical result view-model is not yet a single shared module.

## Not tested in this amendment

- Populated review/correction/audit/locking browser workflow.
- Full class/student/enrolment/examination workflow.
- Independent desktop reopen of PDF/Excel exports.
- Populated mobile review at 360/375/390.
- Cold-offline/service-worker matrix.
- Large-class UI performance.
- Physical OMR qualification (deferred; no printer).

## Release status

Not production-release-qualified. Automated tests pass, but populated browser journeys, scale/corruption recovery, offline and physical OMR evidence are missing.