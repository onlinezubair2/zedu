# ZEDU-OMR-CRP-01 — Phase 5.11 Resampling Methods Specification

**No duration metric is used.**

## Implemented
- Area downsampling to `round(W*factor) × round(H*factor)`, then output to the original 2480×3508.
- Output kernels:
  - `nearest` — nearest sample from the downscaled buffer.
  - `bilinear` — bilinear sample from the downscaled buffer.
  - `bicubic` — currently bilinear interpolation; it is **not** a true cubic kernel and is labelled as such.
- No source/target dimension metadata is altered; the production input remains 2480×3508.

## Controls
P61-RS-01..08: factors 0.85/0.70 across S50/S100/S150/S200 with area/bilinear/nearest/bicubic labels.

## Limitations
- This is a synthetic image-processing model, not a physical scanner/camera model.
- True bicubic and windowed-sinc kernels are not implemented.
- Compression is not implemented for lossy formats; see the compression report.
