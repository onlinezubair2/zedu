# P0.10 Failure Analysis

## Passing safety checks
- Canonical E2 output preserved exactly (0/250 differences).
- Half-scale and different-aspect transformed inputs preserved E2 output (0/250 differences each).
- Invalid image dimensions rejected as `INVALID_IMAGE`.
- Missing homography rejected as `INVALID_GEOMETRY`.
- Canonical out-of-bounds bubble rejected as `out-of-bounds`.

## Remaining risks
- Real perspective/rotation and real camera blur were not tested.
- The adapter has no calibrated confidence; confidence is explicitly `null`.
- A missing/out-of-bounds region is failed closed, but the adapter does not create a human-review item automatically; the caller must preserve the status.
- Very-low-contrast and blank images were not exhaustively tested.
- No production persistence/review integration exists.

## Distinction
Recognition errors are separate from geometry rejection and invalid-input rejection. No aggregate accuracy figure combines them.
