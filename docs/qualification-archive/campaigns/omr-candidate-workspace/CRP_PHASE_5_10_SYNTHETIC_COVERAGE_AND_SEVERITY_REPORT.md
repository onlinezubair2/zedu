# ZEDU-OMR-CRP-01 — Phase 5.10 Synthetic Coverage and Severity Report

**No duration metric is used.**

## Coverage
- Resampling factors: 0.85, 0.70 across S50/S100/S150/S200; 0.50/0.35 from P59.
- Quantization: step 16 alone; step 12 with light marks.
- Answer-area: light 160/165, shadow .95, perspective .01/.02, rotation, noise.
- Four ADM templates.
- P60: 12 runs; 4 recognition-evaluable; 8 upstream resampling failures.

## Boundaries
- 0.85: QR passes; marker detection fails (1 marker).
- 0.70 and below: QR and marker detection fail.
- Quantize 16 alone passes.
- These are synthetic nearest-neighbor resampling effects, not physical scanner/camera tolerances.
