# ZEDU-OMR-CRP-01 — Phase 5.11 Resampling and ArUco Interaction Report

**No duration metric is used.**

- P61 area-downsampled kernels at 0.85/0.70: four markers detected 8/8; registration 8/8.
- P59/P60 earlier direct nearest-neighbour: marker detection fell to one marker at 0.85/0.70, causing registration failure.
- P58 marker shape/edge occlusion at 25% passed; full-center occlusion and noise80 failed.
- The earlier "markers fail before QR" ordering is implementation-dependent and was not reproduced with the P61 area-downsampled kernels.

## Limitation
No three-marker recovery was used or claimed. Physical marker/printing degradation remains untested.
