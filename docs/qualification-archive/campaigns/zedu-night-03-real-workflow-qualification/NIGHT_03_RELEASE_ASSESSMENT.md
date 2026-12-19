# Night 03 Release Assessment

## Decision

`SUBSTANTIAL VALIDATION PROGRESS — GAPS REMAIN`

## Advanced

- Real UI populated workflow: 2 classes, 20 students, exam, 10 results.
- Student import repaired and verified through the real UI.
- Review route now loads persisted results; review decision persisted.
- Examination lock implemented and verified through the UI; post-lock result change rejected.
- Reload persistence verified.
- PDF/XLSX/CSV/JSON generated; JSON/CSV agree for 9 complete results; leading zeros/Unicode preserved.
- Mobile review layout at 360/375/390 has no overflow.
- Cold-offline shell/read routes pass.
- 1,000-row results list renders in ~693 ms with no errors.
- Full suite: 98 suites, 0 failed.

## Not qualified

- Review correction does not recalculate question scores/totals; seeded scores were already present.
- Original scan image and review crop are not displayed in this build.
- PDF field/page-break verification and desktop reopen remain open.
- Backup crash/power-loss and large/corrupt archive recovery remain open.
- Offline writes and service-worker update transition remain open.
- 3,000-student and memory/export scale remain open.
- Physical OMR remains deferred.

## Release status

Not production-release-qualified. Core teacher UI paths are materially better and populated evidence exists, but the review-rescoring and image-evidence gaps are release-critical for a dependable examination product.