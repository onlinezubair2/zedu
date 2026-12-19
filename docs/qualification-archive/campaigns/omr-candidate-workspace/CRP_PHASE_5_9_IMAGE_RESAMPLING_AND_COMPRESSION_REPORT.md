# ZEDU-OMR-CRP-01 — Phase 5.9 Image Resampling and Compression Report

**No duration metric is used.**

| Base | Condition | QR | Markers | Registration | Evaluable |
|---|---|---:|---:|---|---|
| P59-RS-01 | downsample factor 0.50 | fail | 1 | fail | no |
| P59-RS-02 | 8-bit quantization step 16 | pass | 4 | pass | yes |
| P59-RS-03 | resample 0.50 + quant 12 | fail | 1 | fail | no |
| P59-RS-04 | downsample factor 0.35 | fail | 1 | fail | no |
| P59-BASE-04 | resample 0.70 + light/shadow/perspective | fail | 1 | fail | no |

## Findings
- Aggressive synthetic resampling at 0.35–0.50 defeated QR and marker detection in this matrix.
- Quantization step 16 alone passed.
- Resampling 0.70 combined with answer-area degradation failed upstream on S200.
- The quantization test is a synthetic intensity-quantization proxy, not a JPEG or physical compression claim.
- No universal resampling tolerance is claimed.
