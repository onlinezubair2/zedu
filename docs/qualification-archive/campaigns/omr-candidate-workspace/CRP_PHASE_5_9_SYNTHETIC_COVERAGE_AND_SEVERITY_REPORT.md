# ZEDU-OMR-CRP-01 — Phase 5.9 Synthetic Coverage and Severity Report

**No duration metric is used.**

## Coverage
- QR occlusion shapes: center, four edges, corner, circle, strip, irregular; center 25/35/45%; lowcontrast30/blur3/noise80; rotation/perspective combinations.
- Marker occlusion shapes: edge, corner, circle, strip, irregular; one/two markers; shadow, blur3, lowcontrast30, noise80; perspective.
- Resampling: 0.35, 0.50, 0.70; quantization step 12/16; combined.
- Answer area: light marks 160/165, shadow .95, perspective, rotation, noise.
- Four ADM templates.

## Boundary observations
- QR center/corner/circle/strip at 25% failed; edges and one irregular pattern passed.
- Marker 25% shape occlusion passed; full-center and noise80 failed.
- Resampling 0.35–0.50 failed; quantization 16 alone passed; 0.70+answer degradation failed on S200.
- These are synthetic diagnostic values, not physical tolerances.
