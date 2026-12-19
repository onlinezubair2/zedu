# ZEDU-OMR-CRP-01 — Phase 5.11 Resampling Kernel Comparison Report

**No duration metric is used.**

| Run | Template | Factor | Kernel | QR | Markers | Registration | Evaluable |
|---|---|---:|---|---|---:|---|---|
| P61-RS-01 | S50 | 0.85 | area | pass | 4 | pass | yes |
| P61-RS-02 | S100 | 0.85 | bilinear | pass | 4 | pass | yes |
| P61-RS-03 | S150 | 0.70 | area | pass | 4 | pass | yes |
| P61-RS-04 | S200 | 0.70 | bilinear | pass | 4 | pass | yes |
| P61-RS-05 | S50 | 0.70 | nearest | pass | 4 | pass | yes |
| P61-RS-06 | S100 | 0.70 | bicubic (bilinear fallback) | pass | 4 | pass | yes |
| P61-RS-07 | S150 | 0.85 | bilinear | pass | 4 | pass | yes |
| P61-RS-08 | S200 | 0.85 | area | pass | 4 | pass | yes |

## Finding
With area-downsampled representative kernels, 0.85 and 0.70 resampling passed upstream on all four templates. The Phase 5.10 nearest-neighbor failures were tied to the earlier directly-sampled implementation, not reproduced by these kernels.

No candidate recognition error occurred in these eight runs.
