# ZEDU-OMR-CRP-01 — Phase 5.11 Synthetic Coverage and Severity Report

**No duration metric is used.**

## Coverage
- Resampling kernels: area/bilinear/nearest/bicubic-label; factors 0.85/0.70 across all four templates.
- New independent P61 answer-area bases: light 160/165 + shadow .95 across all four templates.
- Compression: not performed; no lossy encoder available.
- Geometry oracle: not established.

## Boundaries
- P61 area-downsampled kernels at 0.85/0.70 passed QR, four markers and registration 8/8.
- P59/P60 direct nearest-neighbour failures were not reproduced by the P61 kernel implementation, demonstrating implementation sensitivity.
- No physical scanner/camera claim is made.
