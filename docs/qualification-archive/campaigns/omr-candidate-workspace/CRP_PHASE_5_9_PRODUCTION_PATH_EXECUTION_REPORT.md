# ZEDU-OMR-CRP-01 — Phase 5.9 Production-Path Execution Report

**No duration metric is used.**

## 1. Stage results
| Stage | Result |
|---|---:|
| QR found | 9/18 |
| M00 decoded | 9/18 |
| ADM resolved | 9/18 |
| Four markers | 12/18 |
| Registration | 9/18 |
| Recognition-evaluable | 9/18 |

## 2. Evaluable recognition
- 9 bases / 4,400 bubbles.
- Baseline: 4,100 correct; 0 false-filled; 300 false-empty; 0 review.
- Immutable snapshot: 4,400 correct; 0 false-filled; 0 false-empty; 0 review.

## 3. Upstream failures
Nine P59 identities fail before recognition: three QR shapes, three resampling conditions, P59-BASE-04 and both combined cases. They are retained as `not evaluable` and are not counted as recognition successes.
