# Night 07 Performance Regression

Three runs per size, Chromium 1366×900, deterministic results.

| Students | Min | Median | Max |
|---:|---:|---:|---:|
| 100 | 252 ms | 253 ms | 258 ms |
| 300 | 318 ms | 323 ms | 341 ms |
| 500 | 416 ms | 435 ms | 443 ms |
| 1,000 | 641 ms | 648 ms | 659 ms |
| 3,000 | 1,492 ms | **1,591 ms** | 1,639 ms |

Night 06 single-run 3,000 value was 1,654 ms; Night 07 median 1,591 ms, no regression signal.

No page errors. No long-task/memory instrumentation. No pagination/virtualization.

## Classification

3,000-row render within ~1.6 s: **PASS**. Memory/long-task qualification: **PARTIAL**.