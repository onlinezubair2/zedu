# ZEDU-OMR-CRP-01 — Phase 5.10 Production-Path Execution Report

**No duration metric is used.**

## 1. P60 runs
12 runs: 8 resampling probes + 4 new independent answer-area bases.

| Stage | Result |
|---|---:|
| QR found | 8/12 |
| M00 decoded | 8/12 |
| ADM resolved | 8/12 |
| Four markers | 4/12 |
| Registration | 4/12 |
| Recognition-evaluable | 4/12 |

## 2. Recognition (evaluable)
- 4 bases / 2,000 bubbles.
- Baseline: 1,500 correct; 0 false-filled; 500 false-empty.
- Immutable v3: 2,000 correct; 0 false-filled; 0 false-empty.

## 3. Upstream
Eight resampling probes failed before recognition: 0.85 (marker failure), 0.70 (QR+marker), 0.50/0.35 (QR+marker), combined. They remain `not evaluable` and are not counted as recognition results.
