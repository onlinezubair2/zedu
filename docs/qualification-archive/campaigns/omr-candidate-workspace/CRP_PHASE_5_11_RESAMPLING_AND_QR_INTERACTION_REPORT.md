# ZEDU-OMR-CRP-01 — Phase 5.11 Resampling and QR Interaction Report

**No duration metric is used.**

- P61 area/bilinear/nearest/bicubic-labelled kernels at 0.85 and 0.70: QR decoded 8/8.
- P59/P60 earlier direct nearest-neighbour failures: QR failed at 0.70 and below; center/shape occlusion also failed.
- The different outcomes show that the **resampling implementation**, not only the nominal factor, controls QR survival.
- No QR value was injected; actual jsQR decoding was used.

## Limitation
True cubic/windowed-sinc and lossy compression were not exercised. A universal QR resampling tolerance is not claimed.
