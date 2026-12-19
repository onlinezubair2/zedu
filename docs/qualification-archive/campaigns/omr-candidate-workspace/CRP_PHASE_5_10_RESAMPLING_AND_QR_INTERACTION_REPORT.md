# ZEDU-OMR-CRP-01 — Phase 5.10 Resampling and QR Interaction Report

**No duration metric is used.**

| Condition | QR result |
|---|---|
| no resample | pass |
| resample 0.85, all four templates | pass |
| resample 0.70, all four templates | fail |
| resample 0.50/0.35 | fail |
| resample 0.70 + answer degradation | fail |
| quantize 16 | pass |

## Finding
QR tolerates 0.85 resampling in this synthetic nearest-neighbor transform, but fails at 0.70 and below. The failure is upstream QR detection, not ADM or recognition. No universal resampling tolerance is claimed.
