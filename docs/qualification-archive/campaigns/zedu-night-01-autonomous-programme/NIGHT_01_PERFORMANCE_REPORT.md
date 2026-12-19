# Night 01 Performance Report

## Measurements

- Build: PASS; Vite about 6-10 seconds; service worker 66 files / about 3.1 MB.
- Synthetic 1,000 students x 50 questions: score ~117 ms, rank/percentile/grade ~13 ms.
- Browser route render: all 13 verified routes loaded within the existing 900 ms check window with no errors.

## Risks

- Heavy chunks: ExcelJS ~938 kB, PDF worker ~1.38 MB, jsPDF ~383 kB, PDF ~334 kB, demo seed ~332 kB.
- No populated 1,000-student UI or memory profile was run.
- Backup dumps all stores into memory; image stores may be large.

## Optimizations

No risky code-splitting change was made. A future release should lazy-load export libraries and test large result lists.

## Verdict

No regression; **PARTIAL** performance qualification.
