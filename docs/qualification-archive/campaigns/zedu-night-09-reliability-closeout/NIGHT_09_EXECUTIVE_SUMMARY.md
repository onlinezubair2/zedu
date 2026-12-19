# Night 09 Executive Summary

## What works

- 18/18 browser scoring scenarios covering 20 required behaviours.
- 18/18 exact grade-boundary below/exact/above cases across 40–90.
- 17/17 tested consumer fields; corrected/locked result consistent across detail, list, analysis, CSV, JSON, XLSX and PDF content.
- Result detail shows examination identity, totals, answers and review history.
- 102 suites, check/lint/build/verify pass.
- Reload/browser-restart persistence and export consistency retained.

## Repaired

- `expandReads` now preserves already-expanded reads instead of dropping them, fixing fixture/legacy read loss.
- Result-detail examination identity.
- Earlier section/subject/answer/max/PDF/analysis fixes retained.

## Independently verified

- Exact grade boundaries and full scoring matrix.
- Consumer field checks and exports.
- PDF text/geometry; graphical rendering from Night 07.

## Still release-critical

- Human/desktop PDF visual signoff.
- Process-kill/quota/power-loss recovery.
- Production crop generation/persistence and real camera.
- Full class/grade-distribution/result-card/export contract.
- Physical OMR excluded.

## Decision

`APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN`

## Recommendation

Do not start another broad nightly programme. Run one focused reliability closeout for PDF signoff, crop/camera lifecycle and storage interruption; then re-assess release candidacy.