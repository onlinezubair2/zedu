# P0.10 Geometry Bridge Report

## Baseline
- Frozen E2 expects a 2481x3508 canonical grayscale buffer and template-space bubble geometry.
- The adapter accepts arbitrary source dimensions plus an optional source→template homography.

## Tested transformations
| Case | Source dimensions | Transformation | Bubbles | E2 differences |
|---|---:|---|---:|---:|
| Canonical | 2481x3508 | none | 250 | **0** |
| Half-scale | 1240x1754 | scale H | 250 | **0** |
| Different aspect | 1600x2200 | separate x/y scale H | 250 | **0** |

The source fixture was `E2G-D-01-severe` (250 bubbles, genuine marks). All transformed dimensions produced the same E2 states as the canonical direct run.

## Fail-closed checks
- Bad image dimensions/data length → `INVALID_IMAGE`.
- Non-canonical input without homography → `INVALID_GEOMETRY`.
- Canonical out-of-bounds bubble → `out-of-bounds`.
- Degenerate/missing geometry → `INVALID_GEOMETRY` or `processing-failure`.

## Limitation
The tested H matrices are axis-aligned scales; a real perspective homography and rotated capture remain to be tested. No independent ADM geometry oracle exists.
