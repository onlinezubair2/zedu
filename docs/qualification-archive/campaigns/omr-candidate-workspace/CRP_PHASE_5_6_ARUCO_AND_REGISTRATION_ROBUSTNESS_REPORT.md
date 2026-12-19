# ZEDU-OMR-CRP-01 — Phase 5.6 ArUco and Registration Robustness Report

**No duration metric is used.**

## 1. Cases
- P56-BASE-06: marker occlusion.
- P56-BASE-08: marker low contrast.
- P56-BASE-09: marker blur.
- P56-BASE-10: marker low contrast + QR blur.

Actual `js-aruco2` detection, `fitAdmHomography` and registration were used; no injected coordinates.

## 2. Results
| Base | Marker mode | Markers | Registration | Recognition |
|---|---|---:|---|---|
| P56-BASE-06 | occlusion | **0** | **no** | not evaluable |
| P56-BASE-08 | low contrast | 4 | yes | evaluable |
| P56-BASE-09 | blur | 4 | yes | evaluable |
| P56-BASE-10 | low contrast | 4 | yes | evaluable |

## 3. Conclusion
Marker occlusion causes a real four-marker/registration failure and is reported as upstream failure, not bubble error. Tested low-contrast/blur did not defeat detection in this matrix. Stronger partial marker degradation remains untested.
