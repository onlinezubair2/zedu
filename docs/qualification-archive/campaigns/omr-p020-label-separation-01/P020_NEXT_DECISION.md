# P0.20 Next Decision

## Decision

`3. LABEL CONTAMINATION RESOLVED — OTHER RECOGNITION ISSUES REMAIN`

## Basis

- P0.19 answer reviews: 2,295; P0.20 answer reviews: 0.
- P0.19 identity reviews: 474; P0.20 identity reviews: 0.
- P0.20 expected-clean sheets: 72/72 review-clean, including 24/24 locked holdout.
- 100% answer accuracy and 100% identity exact-match on valid unambiguous sheets.
- Zero false-filled and zero false-empty errors.
- Zero label ink inside sampling regions at 0.5x, 1x and 2x raster scales.

The label-separation mission is achieved.

The overall result is not a clean pass because:

- Frozen E2 classifies deliberately ambiguous gray fills as marked; 0/18 ambiguous questions were safely reviewed.
- Raw marker detection produced 9 spurious IDs and 3 duplicate-detection sheets across 90 sheets. Required markers were still found and registration residual remained acceptable after first-occurrence selection.

## Readiness

The revised `ADM-X50-v3` format is ready for a further isolated implementation evaluation focused on label separation, registration robustness and transform handling.

It is not ready for:

- Production integration.
- Candidate promotion.
- Template replacement.
- Physical validation claims.

## Required follow-up

1. Define and test an ambiguity policy for gray/partial marks without weakening the frozen recognition thresholds silently.
2. Add marker debouncing or expected-geometry filtering around the detector, then re-run the same 90-sheet matrix.
3. If those pass, run a new isolated physical print/camera trial with the P0.20 geometry.

No production, E2, C4, P0.12 adapter, threshold or Git changes were made.
