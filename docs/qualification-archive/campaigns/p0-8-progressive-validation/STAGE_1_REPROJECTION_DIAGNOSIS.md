# Stage 1 Reprojection Diagnosis — Preserved Report

**Mode:** Read-only marker/geometry diagnosis. No bubble classification, recapture, threshold change, or production change.

## Per-image summary

| Image | Dimensions | Effective DPI H/V | Raw residual | Normalized @300 dpi | Usable |
|---|---|---|---:|---:|---|
| `BUBBLE-ONLY-01` | 1065×1500 | 129.199 / 128.607 | 2.1802 px | 5.0623 px | No |
| `BUBBLE-ONLY-02` | 1065×1500 | 128.921 / 128.709 | 1.0056 px | 2.3400 px | No |
| `BUBBLE-ONLY-03` | 1058×1500 | 128.568 / 128.658 | 1.1651 px | 2.7187 px | No |

Normalization was consistent: `residualAt300Dpi = rawResidualPx × 300 / effectiveDpi`.

## Dominant marker errors

| Image | Dominant marker(s) | Mean corner errors | Other markers |
|---|---|---|---|
| `BUBBLE-ONLY-01` | 0 and 3 (left side) | 4.045 px and 3.282 px | 0.639 / 0.755 px |
| `BUBBLE-ONLY-02` | none — uniform | 0.921 / 1.261 / 0.886 / 0.955 px | all four similar |
| `BUBBLE-ONLY-03` | 2 (bottom-right) | 3.181 px | 0.434 / 0.404 / 0.642 px |

## Marker size variation

| Image | Mean side | Spread | Apparent size | Angle deviation |
|---|---:|---:|---:|---:|
| `BUBBLE-ONLY-01` | 58.08 px | 9.03% | 11.42 mm | mean 0.85° |
| `BUBBLE-ONLY-02` | 59.75 px | 1.67% | 11.77 mm | mean 0.60° |
| `BUBBLE-ONLY-03` | 59.50 px | 7.13% | 11.76 mm | mean 0.24° |

## Conclusion

- `BUBBLE-ONLY-01` and `BUBBLE-ONLY-03` show local marker-scale/corner anomalies on specific markers; likely paper curvature, lens/edge distortion, or local capture geometry.
- `BUBBLE-ONLY-02` is a uniform marginal failure consistent with low-resolution corner quantization.
- All three are ~129 dpi; the 2 px@300 requirement allows only ~0.86 raw px.
- No common marker dominates all three; this is not evidence of a marker-ID or homography-code defect.
- Recommended action: higher-resolution, flat, centered recapture with markers away from extreme edges. Do not change the threshold or algorithms.
