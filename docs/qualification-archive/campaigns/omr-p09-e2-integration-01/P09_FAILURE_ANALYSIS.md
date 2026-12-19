# P0.9 Failure Analysis

## Confirmed integration failures
1. **Fixed canvas dimensions.** E2/`frozen-c4` index a 2481x3508 buffer. Production scans are arbitrary dimensions; passing a different buffer can produce out-of-range/undefined pixels and an empty-like result rather than a fail-closed error.
2. **Coordinate-frame mismatch.** E2 expects template-space bubble coordinates. Production maps bubble centres with a homography into scan space and scales radii.
3. **No confidence output.** Production review/confidence routing expects a confidence value; E2 emits only state.
4. **No registration.** E2 does not detect QR/markers, orientation or homography; it assumes an already rectified image.
5. **Fixed fallback threshold.** E2 uses fillAt208 for its fallback; production has a recorded/configurable threshold.
6. **Missing-region safety.** A missing/out-of-range bubble region can become localFill 0/empty rather than an explicit review/error.
7. **No invalid-input contract.** E2 has no unprocessed/invalid status and no image-level diagnostics.

## Prototype evidence
- 450-bubble sample: production 100 correct/350 FF; C4 406/0/40 FE/4 review; E2 446/0/0/4.
- E2 is promising at the bubble level on rectified template-resolution images.
- That does not make it directly insertable into the production path.

## Safety conclusion
A direct integration could silently turn a missing/invalid region into an empty answer. That is not acceptable. The integration remains blocked until a fail-closed adapter or a refactored E2 interface exists.
