# Night 06 Release Assessment

## Decision

`SUBSTANTIAL VALIDATION PROGRESS — GAPS REMAIN`

## Qualified

- Corrected result is consistent across result detail, results list, analysis, CSV, JSON and XLSX for tested fields.
- Result detail now shows max marks correctly, current section/subject totals, question keys/student answers and review history.
- Analysis excludes pending results from count/mean/median/distribution/ranking.
- PDF text: 11 pages, 9/9 rolls and full names, 0 ellipsis, 0 out-of-bounds text items.
- Negative marking, partial credit and rank/tie correction pass in browser.
- Review survives reload and browser restart with result/history/rank intact.
- Result list renders 3,000 rows in 1,654 ms without errors.
- 102 suites, check/lint/build/verify pass.

## Not qualified

- PDF graphical page rendering, clipping/overlap, page-break header repetition and desktop reopen.
- Full 20-scenario browser scoring matrix.
- Tab closure/process kill/power loss/quota failure.
- Real camera crop generation/persistence.
- Analytics/result-card every-field reconciliation and locked-status export.
- Physical OMR.

## Rationale

The corrected/locked result is now materially consistent across the tested consumers and the PDF content is complete. However, visual PDF qualification and full interruption/browser-matrix evidence are still missing, so the stronger classifications are not justified.