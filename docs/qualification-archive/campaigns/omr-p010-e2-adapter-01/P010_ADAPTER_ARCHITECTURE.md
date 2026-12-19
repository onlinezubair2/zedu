# P0.10 Adapter Architecture

**Adapter:** `adapter/e2-adapter.mjs` (isolated; frozen E2/C4 imported read-only)  
**Frozen E2:** `D:\REA cloned apps\spikes\omr-c4-erased-mark-forensics-01\E2-variance-fallback.mjs`  
**E2 SHA-256:** `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`  
**C4 SHA-256:** `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371`

## Pipeline
```
imageData {data,width,height} + source-coordinate bubbles + optional imageToTemplate
  -> validate image/data length/format
  -> if canonical 2481x3508 and no H: use pixels directly
  -> otherwise require invertible H; inverse-warp to canonical 2481x3508
  -> transform each bubble centre/radius into template coordinates
  -> reject non-finite, degenerate, missing and out-of-bounds regions
  -> frozen C4 features/classify
  -> frozen E2 applyE2(c4State, fillAt208, contrast)
  -> output marked/empty/review or explicit invalid/missing/out-of-bounds/processing failure
```

## Design choices
- No E2/C4 modification.
- No production imports or activation.
- No confidence value invented; `confidence: null`.
- Review reason codes are explicit.
- Invalid/missing/out-of-bounds never become marked/empty.
- Full-image homography warp is isolated in the adapter and recorded.

## Current limitations
- The adapter was tested on synthetic fixtures, not real camera scans.
- Rotated/orientation-normalized and very-low-contrast images were not exhaustively tested.
- No browser or memory measurement.
- The adapter is not production code.
