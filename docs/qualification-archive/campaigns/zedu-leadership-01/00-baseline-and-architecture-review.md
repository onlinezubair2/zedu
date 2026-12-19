# 00 — Baseline and Architecture Review

- Repository: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- HEAD: `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`
- `src/app.js` SHA-256: `42C030D2BDEDA13A562FF368CEB3727E352A96A811B67A52CB9D27553B6D2203`
- Starting regression: 104 suites, 5,193 assertions, 0 failures.
- Previous manifests verified: institutional 27/27, RELIABILITY-14 22/22, closeout 31/31, Night 13 45/45, Arabic follow-up 52/52.
- New workspace: `D:\REA cloned apps\spikes\zedu-leadership-01`.

## Existing data available

- Classes, students and enrolments from `EvalBeeRecords`.
- Exams and results from `EvalBeeClone`.
- Result fields: totalScore, maxMarks, percentage, grade, status, subjectScores, review state.
- Institution rows and teaching assignments exist, but no institution switching or tenant isolation.

## Existing analytics

`report-model`, `reports`, `analysis-view`, `ranking`, `scoring` and `review` are retained. The dashboard imports only status semantics from `results.js`; it does not reimplement scoring.

## Scope decision

Build a read-only, single-institution overview. No authentication, role enforcement, staff management, institution switching or multi-tenant model.
