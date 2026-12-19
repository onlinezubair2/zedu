# 10 — Performance and Repeatability

Environment: Windows host, headless Chromium, isolated profile.

| Measure | Observed |
|---|---|
| Restore of fixture + demo dataset | ~106–128 ms |
| Full clone+records dump/load | ~9.8–13.7 ms |
| IndexedDB usage | ~1.15–2.21 MB |
| Quota reported | ~10.74 GB |

The dataset included 79 students, 611 enrolments, 3 campaign results and app demo records. This is a **small/medium teacher dataset**, not a large multi-class institutional dataset.

## Limits

- No 1,000+ result or multi-thousand-student benchmark.
- One or two runs only; no median/worst distribution.
- Memory measurement not available.
- No repeated-operation stress beyond backup/restore retry.

No optimization is recommended.
