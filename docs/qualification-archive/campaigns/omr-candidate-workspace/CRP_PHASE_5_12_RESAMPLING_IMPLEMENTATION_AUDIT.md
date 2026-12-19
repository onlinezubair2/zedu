# ZEDU-OMR-CRP-01 — Phase 5.12 Resampling Implementation Audit

**No duration metric is used.**

## Actual implementation
- Downsample: area average to `round(W*factor) × round(H*factor)`.
- Upsample: nearest or bilinear from the downsampled buffer to 2480×3508.
- Labels:
  - `nearest` = area-down + nearest-up.
  - `bilinear` = area-down + bilinear-up.
  - `bicubic` = **area-down + bilinear-up**; the label is not a true cubic implementation.
- No windowed-sinc implementation.
- Edge handling clamps to source bounds.
- RGBA/gray data are handled as 8-bit 4-channel buffers; source dimensions remain 2480×3508.

## Finding
The labels `nearest` and `bicubic` do not fully describe the implementations. This explains why Phase 5.11 outcomes differed from the earlier direct-nearest P59/P60 failures. No production code is involved.
