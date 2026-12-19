# Night 03 Large-Class Performance

## Procedure

Seeded complete results into isolated browser IndexedDB and opened `/results?examId=perf` at 1366x900. Measured wall-clock navigation plus `.result-row` render completion.

Evidence: `test-results/large-class.json`.

| Students | Render time | Rows observed | Errors |
|---:|---:|---:|---|
| 100 | 353 ms | 100 | 0 |
| 300 | 334 ms | 300 | 0 |
| 500 | 466 ms | 500 | 0 |
| 1,000 | 693 ms | 1,000 | 0 |
| 3,000 | NOT TESTED | — | — |

## Observations

- Results list renders all rows without pagination/virtualization; at 1,000 rows it remains under one second in this environment.
- No page/console errors occurred.
- Memory growth, long tasks and repeated-run medians were not measured.
- Export preparation at 1,000 students was not timed.

## Classification

100–1,000 result list: **PASS for basic render**. Full scale/UX/memory/export qualification and 3,000 students: **NOT TESTED**.