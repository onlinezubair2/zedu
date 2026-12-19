# ZEDU-OMR-CRP-01 — Phase 5.7 Production-Path Execution Report

**No duration metric is used.**

## 1. Runs
19 production-path synthetic runs:
- 4 P56 snapshot-equivalence bases.
- 4 new independent P57 answer-area bases.
- 3 QR-degradation bases.
- 3 QR low-contrast/blur/noise bases.
- 2 marker-occlusion bases.
- 3 marker blur/low-contrast/noise bases.

## 2. Stage results
| Stage | Result |
|---|---:|
| QR found | 16/19 |
| M00 decoded | 16/19 |
| ADM resolved | 16/19 |
| Four markers | 17/19 |
| Registration | 14/19 |
| Recognition-evaluable | 14/19 |

Upstream failures:
- 3 QR failures (occlusion 25/35/45).
- 2 marker/registration failures (one/two marker occlusion).

## 3. Evaluable recognition
- 14 bases; 7,000 bubbles.
- Baseline: 6,050 correct; 0 false-filled; 950 false-empty; 0 review.
- Snapshot/baseline comparison: snapshot 7,000 correct; 0 false-filled; 0 false-empty; 0 review.

Upstream failures are retained in the end-to-end accounting as `not evaluable`; they are not recognition successes.
