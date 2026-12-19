# ZEDU-OMR-CRP-01 — Phase 5.6 Answer-Area Robustness Report

**No duration metric is used.**

## 1. Evaluable answer-area cases
Eight P56 bases passed QR/ADM/marker/registration. They span S50/S100/S150/S200, light marks, shadow, rotation, perspective, blur, contrast and noise.

| Candidate | Bubbles | Correct | False-filled | False-empty | Review |
|---|---:|---:|---:|---:|---:|
| baseline | 4,600 | 3,850 | 0 | 750 | 0 |
| `localbg-masked-v3` | 4,600 | 4,600 | 0 | 0 | 0 |

## 2. Interpretation
- Baseline false-empty appears on light-mark configurations; no false-filled in these eight evaluable bases.
- v3 removed false-empty without false-filled or review.
- This persists across four templates and independent P56 base identities.
- No review-routing behavior was exercised; unsafe ambiguity behavior is unproven.

## 3. Limits
Synthetic diagnostic only; upstream failures are reported separately and excluded from recognition denominators, not counted as recognition failures/successes.
