# ZEDU-OMR-CRP-01 — Phase 5.5 Severity Characterization

**No duration metric is used.**

## 1. Values exercised
- Light mark intensity: 150 and 170 (8-bit gray; production baseline threshold 128).
- Shadow factor on answer area: 0.90 and 0.45.
- Rotation: 2°, 3°, 4°, 6°.
- Perspective coefficient: 0.02, 0.03.
- Blur: 1-pixel radius.
- Contrast: 0.85 and 0.90.
- Global noise: 6 and 12.
- Template scales: S50, S100, S150, S200.

## 2. Observed transitions
- Light marks 150/170 are missed by the production threshold 128 (false-empty) when the local estimator threshold is also below the mark.
- A 0.90 shadow produces empty-paper around 229; a 0.45 shadow produces around 115, which crosses the production threshold and produces false-filled on empty bubbles.
- Rotation/perspective up to the tested values did not defeat QR, marker detection or registration.
- The S200 estimator failure was not caused by geometric registration failure; it was caused by background contamination.

## 3. Status
These are **diagnostic severity values**, not calibrated acceptance bands. They are grounded in the generator parameters and measured pixel/threshold behavior, but no production severity taxonomy or acceptance threshold is established. Larger severity and more templates/conditions remain untested.
