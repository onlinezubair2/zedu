# Recognition Boundary Trace

Representative traces are in `traces/representative-feature-traces.json`. Each trace starts from the preserved PNG, verifies SHA-256, decodes 2481x3508 pixels, samples the recorded geometry, recomputes C4 features, and only then compares with expected ground truth.

| Sheet | Image SHA-256 (prefix) | Geometry | localFill | contrast | C4 state | Expected | Match |
|---|---|---|---|---:|---:|---|---|---|
| SHEET-0046 | `91471a03…` | x=497,y=2404,r=23.5 | 0.4373 | 74.71 | marked | filled | yes |
| SHEET-0050 | `914b29d1…` | x=497,y=2404,r=23.5 | 1.0000 | 174.14 | marked | filled | yes |
| SHEET-0049 | `c9465846…` | x=497,y=2404,r=23.5 | 0.0000 | -3.00 | empty | empty | yes |
| SHEET-0048 | `3eb7a91e…` | x=497,y=2404,r=23.5 | 0.8570 | 26.80 | marked | filled | yes |
| SHEET-0045 (successful control) | `bb4856ea…` | x=497,y=2404,r=23.5 | 0.0000 | -3.71 | empty | empty | yes |
| SHEET-0047 (successful control) | `205e888c…` | x=497,y=2404,r=23.5 | 0.0000 | -12.95 | empty | empty | yes |

## Boundary
- Input: decoded 8-bit grayscale PNG at 2481x3508.
- Sampling: inner radius `0.70 * r`; ring outside `1.15 * r` up to `1.5 * r`.
- Features: inner mean, ring mean/std, local dark fraction with cut `bgMean - max(8, 0.8*bgStd)`, contrast `bgMean - innerMean`.
- C4: `localFill >= 0.14 && contrast >= 10` → marked; `localFill <= 0.09` → empty; otherwise review.
- No ground-truth value is loaded until the `C4 state` field is complete.

## Limitations
The trace is representative, not every bubble. The full replay is independently reproducible via `harness/independent-c4-replay.mjs` and `harness/reconcile-results.mjs`.
