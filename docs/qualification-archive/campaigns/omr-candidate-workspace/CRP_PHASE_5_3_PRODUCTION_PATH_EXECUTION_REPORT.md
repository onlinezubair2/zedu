# ZEDU-OMR-CRP-01 — Phase 5.3 Production-Path Execution Report

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Execution path
For each P53 sheet, the harness invoked:
1. actual `decodeSheetQr` (jsQR);
2. actual `resolveAdmTemplate`;
3. actual `detectMarkers` (js-aruco2);
4. actual `fitAdmHomography` and `homographyScale`;
5. production ADM map coordinates;
6. baseline `decodeSheet`/`readAdmSheet` or isolated callback-free candidate sampling at the transformed production centers;
7. production `routeQuestion`/`readSheet` routing.

No injected marker detection was used. No production source was modified.

## 2. Stage success
| Stage | Success |
|---|---|
| QR found | 8/8 |
| M00 schema | 8/8 |
| ADM template resolved | 8/8 |
| Four markers detected | 8/8 |
| Homography fitted | 8/8 |
| Baseline `decodeSheet` | 8/8 |
| Candidate evaluated on same input | 8/8 |

## 3. Observation
The actual production pipeline is synthetically exercised. The candidate is evaluated after the actual QR/ADM/detection/registration stages; only the bubble measurement/decision is candidate-specific.

## 4. Evidence
`runs/p53-01..08/result.json` contains stage observations plus baseline/candidate scores. `sheet.ppm` and `truth.json` preserve inputs and truth.

This is not formal validation, a frozen-holdout result, physical evidence or production acceptance.
