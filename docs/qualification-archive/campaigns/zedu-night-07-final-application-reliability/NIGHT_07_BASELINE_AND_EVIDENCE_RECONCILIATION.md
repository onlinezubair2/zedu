# Night 07 Baseline and Evidence Reconciliation

- Branch `main`, HEAD `06a53cdc35ac810af4106bcffe2e6ba5c4a08d40`; no Git mutation.
- Night 06 manifest verified clean; Night 05/04 clean; Night 01/Night 03 known gaps.
- Current suite: **102 suites, 0 failed**.
- Night 06 reported PDF visual gap; Night 07 found a working graphical renderer path using browser pdfjs + Chromium canvas.

## Source changes confirmed

- Night 04 review recalculation/history/lock.
- Night 05 PDF dynamic text fitting.
- Night 06 consumer fixes and PDF table header repetition.
- Night 07 fixes: PDF table end position/topic-section overlap; analysis pending exclusion; review section/subject/answer display; grade-scan question metadata.
- Night 07 test: `p0-night06-consumer-consistency-selftest.js` (10 assertions).

## Reconciliation

Night 06 consumer checks were reproduced on Night 07 with a fresh populated run: 14/14 checks true. PDF text: 9/9 complete rolls/names, 0 ellipsis. Large 60-result PDF: 63 pages, table headers on pages 1 and 2, 0 text-box overlaps on pages 1–3, 60/60 rolls present.