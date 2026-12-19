# ZEDU-OMR-CRP-01 — Phase 5.9 QR Occlusion Shape and Position Report

**No duration metric is used.**

| Base | QR condition | QR result |
|---|---|---|
| P57-QR-01/02/03 | center rectangles 25/35/45% | fail |
| P58-QR-01/02/03/04 | left/right/top/bottom edge 25% | pass |
| P59-QR-01 | corner 25% | fail |
| P59-QR-02 | circle 25% | fail |
| P59-QR-03 | vertical strip 25% | fail |
| P59-QR-04 | irregular two-region 25% | pass |
| P58-QR-05/06/07 | lowcontrast30/blur3/noise80 | pass |
| P59-CB-01/02 | shape occlusion + combined degradation | fail |

## Findings
- Occlusion percentage alone is not predictive; shape and position materially change QR decoding.
- Center, corner, circle and strip occlusion at 25% failed in this matrix; edge strips and one irregular two-region pattern passed.
- Stronger contrast/blur/noise alone passed in the tested cases.
- No universal boundary is claimed.
