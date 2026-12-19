# P0.9 E2 Interface Contract

## Frozen source
`D:\REA cloned apps\spikes\omr-c4-erased-mark-forensics-01\E2-variance-fallback.mjs`

SHA-256: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`

## Public interface
- `applyE2(c4State, fillAt208, contrast) -> 'marked' | 'empty' | 'review'`
- C4 dependency: `frozen-c4.mjs` `features(gray, b)` and `classify(features)`.

## Inputs
- `gray`: a **2481x3508** single-channel byte buffer indexed as `y*2481+x`.
- `b`: bubble geometry `{x, y, radius}` in template coordinates.
- `fillAt208`: independently computed inner fill ratio at fixed threshold 208.
- `contrast`: C4 `bgMean - innerMean`.

## Outputs
- `marked`, `empty`, or `review`.
- No confidence score.
- No unprocessed/invalid outcome.
- No image-level status or diagnostics.

## Preconditions
- Full image already rectified/oriented to the template frame.
- Bubble centres already in template coordinates.
- No markers/QR/registration performed by E2.

## Compatibility mismatches
1. E2 hardcodes 2481x3508; production scans can be arbitrary dimensions.
2. Production uses homography-mapped centres and scaled radii; E2 expects template coordinates.
3. Production has confidence/review reasons; E2 has no confidence value.
4. E2 uses fixed threshold 208 for fallback evidence; production threshold is configured/recorded.
5. Missing/out-of-bounds regions silently yield empty-like features; unsafe unless the adapter rejects them.
