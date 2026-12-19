# ZEDU-OMR-CRP-01 — Phase 5.7 ArUco Degradation Experiment Register

**No duration metric is used.**

| Run | Base | Template | Marker mode | Markers | Registration | Evaluable |
|---|---|---|---|---|---|---|
| P57-MK-01 | P57-MK-01 | S50 | occlude marker 1 | 3 | fail | no |
| P57-MK-02 | P57-MK-02 | S100 | occlude markers 1–2 | 2 | fail | no |
| P57-MK-03 | P57-MK-03 | S150 | blur | 4 | pass | yes |
| P57-MK-04 | P57-MK-04 | S200 | low contrast | 4 | pass | yes |
| P57-MK-05 | P57-MK-05 | S50 | noise | 4 | pass | yes |

Actual js-aruco2 detection and `fitAdmHomography` were used. No coordinates were injected.
