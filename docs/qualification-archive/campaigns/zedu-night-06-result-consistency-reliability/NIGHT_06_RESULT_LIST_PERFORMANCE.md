# Night 06 Result List Performance

Deterministic seeded results, Chromium 1366×900, one run per size.

| Students | Render time | Rows | Errors |
|---:|---:|---:|---|
| 100 | 250 ms | 100 | 0 |
| 300 | 568 ms | 300 | 0 |
| 500 | 538 ms | 500 | 0 |
| 1,000 | 786 ms | 1,000 | 0 |
| 3,000 | 1,654 ms | 3,000 | 0 |

Evidence: `test-results/large-class.json`.

## Limitations

- Single run, not median/max across repeated runs.
- No long-task/memory instrumentation.
- No pagination/virtualization; all rows render.
- Export preparation not measured.

## Classification

3,000-row basic render: **PASS** under 2 seconds in this environment. Full performance qualification: **PARTIAL**.