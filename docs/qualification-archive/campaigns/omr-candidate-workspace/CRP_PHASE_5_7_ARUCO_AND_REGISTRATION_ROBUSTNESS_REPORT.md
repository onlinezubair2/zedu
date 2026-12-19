# ZEDU-OMR-CRP-01 — Phase 5.7 ArUco and Registration Robustness Report

**No duration metric is used.**

## Findings
- One occluded marker produced 3 detected markers and registration failure.
- Two occluded markers produced 2 detected markers and registration failure.
- Marker blur, low contrast and noise did not defeat detection in the tested cases.
- Registration failure is retained as an upstream failure; it is not counted as a bubble-recognition error.

## Boundary
Marker occlusion boundary is below one full marker in this matrix; partial marker occlusion and marker-region shadow/resampling beyond the tested modes remain uncharacterized.

## Evidence
`runs/p57-mk-01..05/result.json`; actual detector and homography.
