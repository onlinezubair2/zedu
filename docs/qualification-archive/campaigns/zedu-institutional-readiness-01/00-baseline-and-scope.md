# 00 — Baseline and Scope

- Repository: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- HEAD: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- `src/app.js` SHA-256: `42C030D2BDEDA13A562FF368CEB3727E352A96A811B67A52CB9D27553B6D2203`
- Existing regression: 104 suites, 5,193 assertions, 0 failures.
- Evidence manifests verified: RELIABILITY-14 22/22, closeout 31/31, Night 13 45/45, Arabic follow-up 52/52.
- New workspace: `D:\REA cloned apps\spikes\zedu-institutional-readiness-01`.

## Scope

Assess operational maturity at teacher, academic-leadership and institution levels. No reliability, scoring, review, PDF, OMR, database or export redesign. No production changes were made.

## Evidence sources

- Existing route/service inspection.
- New isolated browser fixture (`tests/institutional-ui.mjs`) with two classes, two exams, institution and assignment.
- Prior qualified scoring/export/PDF/reliability evidence.
- New final regression logs.

## Limits

Automated UI evidence is not a human usability study. No real camera, printer, physical OMR or live institutional deployment was available.
