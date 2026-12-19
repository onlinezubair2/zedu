# Performance Baseline

## Build

- Vite transformed 525 modules.
- Service worker precached 66 files (about 3,067 KB).
- Chunks over 500 kB: ExcelJS ~938 kB, PDF worker ~1,376 kB, jsPDF ~383 kB, PDF ~334 kB, demo seed ~332 kB, html2canvas ~201 kB.

## Route/browser

- All 13 browser-verified routes rendered within the existing verify script’s 900 ms wait window with zero errors.
- No route-level lazy chunk failed to load.

## Synthetic computation

A 1,000-student, 50-question scoring probe:

- scoring: about 117 ms
- rank/percentile/grade batch: about 13 ms

This is a local CPU probe, not a browser profile.

## Limitations

- No 30/100/300/500/1,000 student UI dataset was loaded through IndexedDB in this programme.
- No memory-leak or long-session profile was run.
- Results are indicative, not release benchmarks.
