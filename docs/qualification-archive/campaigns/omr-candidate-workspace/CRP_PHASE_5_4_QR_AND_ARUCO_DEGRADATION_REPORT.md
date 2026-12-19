# ZEDU-OMR-CRP-01 — Phase 5.4 QR and ArUco Degradation Report

**No duration metric is used.**

## 1. Degradations applied
- Whole-image blur (P54-BASE-09/11).
- Contrast reduction and global noise (P54-BASE-10/12).
- Rotation/perspective (P54-BASE-05–08/11–12).
- QR and markers remained clean in some bases and were co-degraded in others.

The actual production QR decoder and `js-aruco2` detector were used; no marker injection.

## 2. Stage results
All 12 P54 sheets:

| Stage | Success |
|---|---:|
| QR found | 12/12 |
| M00 decoded | 12/12 |
| ADM template resolved | 12/12 |
| Four markers detected | 12/12 |
| Homography fitted | 12/12 |
| Baseline decode | 12/12 |

No upstream stage failure was observed in this matrix. This is an observed result, not a guarantee that QR/marker degradation cannot fail; stronger degradation remains untested.

## 3. Separation
Stage outcomes are recorded in each `runs/p54-*/result.json`; bubble metrics are reported separately and are not counted when an upstream stage is not evaluable.
