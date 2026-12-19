# ZEDU-OMR-CRP-01 — Phase 5.7 Synthetic Coverage and Severity Report

**No duration metric is used.**

## Coverage
- ADM templates: S50, S100, S150, S200.
- Answer area: clean, light 160/170, shadow 0.90/0.95, perspective .02/.03/.04, rotation 4°/5°/6°, noise, blur, contrast.
- QR: occlusion 25/35/45%, low contrast, blur, noise.
- Markers: one/two marker occlusion, blur, low contrast, noise.
- 19 P57-related production-path runs; 14 recognition-evaluable.

## Severity boundaries observed
- QR occlusion below 25% already failed in this generator.
- One occluded marker is sufficient for registration failure; two markers also fail.
- Tested QR/marker blur, low contrast and noise did not fail upstream.
- Light marks 160/170 and shadow ~0.95 expose baseline false-empty; snapshot v3 corrects them on evaluable bases.

These are diagnostic generator values, not calibrated physical severity bands. No physical equivalence is claimed.
