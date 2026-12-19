# ZEDU-OMR-CRP-01 — Phase 5.10 Resampling and ArUco Interaction Report

**No duration metric is used.**

| Condition | Detected markers | Registration |
|---|---:|---|
| no resample | 4 | pass |
| resample 0.85, all four templates | 1 | fail |
| resample 0.70, all four templates | 1 | fail |
| resample 0.50/0.35 | 1 | fail |
| quantize 16 | 4 | pass |

## Finding
Marker detection fails earlier than QR under this resampling transform: at 0.85, QR passes but only one marker is detected, so registration fails. No three-marker substitution was used or observed. Failure is upstream marker detection/registration, not answer recognition.
