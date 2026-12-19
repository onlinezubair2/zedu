# ZEDU-OMR-CRP-01 — Phase 5.10 Resampling Failure Reconstruction

**No duration metric is used.**

## 1. Matched resampling results
| Condition | Templates | QR | Markers | Registration | Earliest failure |
|---|---|---:|---:|---|---|
| resample 0.85 | S50/S100/S150/S200 | pass | 1 | fail | marker detection |
| resample 0.70 | S50/S100/S150/S200 | fail | 1 | fail | QR detection (also markers) |
| resample 0.50 (P59) | S50/S150 | fail | 1 | fail | QR detection |
| resample 0.35 (P59) | S200 | fail | 1 | fail | QR detection |
| resample 0.70 + answer degradation (P59-BASE-04) | S200 | fail | 1 | fail | QR detection |
| quantize 16 (P59-RS-02) | S100 | pass | 4 | pass | none |

## 2. Key finding
At factor 0.85, QR decoding still succeeds but only one marker is detected, so registration fails. This places the earliest failure at **marker detection**, not answer recognition. At 0.70 and below, QR also fails.

The failures occur before recognition; none of these fixtures is a recognition-stage false-filled/false-empty case.

## 3. Cause boundary
The current synthetic resampler is a nearest-neighbor down/up transform. It aliases the small marker modules earlier than the larger QR modules. This is a property of the synthetic resampling implementation, not a proven physical camera or scanner limitation.
