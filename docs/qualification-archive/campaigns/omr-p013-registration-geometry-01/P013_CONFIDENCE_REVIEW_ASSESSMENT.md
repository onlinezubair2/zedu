# P0.13 Confidence and Review Assessment

E2 exposes no calibrated confidence. It emits marked/empty/review; the adapter correctly keeps `confidence: null` and adds explicit review reasons.

## Assessment
- No defensible calibration data exists for a numeric confidence.
- Inventing a threshold-derived confidence would be misleading.
- Uncertain classifications remain review, not automatically accepted.

## What calibration would require
- Independent labeled physical captures across devices/lighting/paper.
- Per-bubble error/feature distributions.
- A held-out calibration set separate from validation and stress.
- A documented calibration method and reliability curve.
- External validation of the calibration.

No confidence model is approved.
