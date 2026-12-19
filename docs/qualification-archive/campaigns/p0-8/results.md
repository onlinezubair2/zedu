# P0.8 real-device recognition spike — results

Generated: 2026-12-15T12:28:19.853Z

**Classification: P0.8 FAIL — ONE OR MORE REAL-DEVICE EXIT CRITERIA FAILED**

| Criterion | Required | Result | Status |
|---|---|---|---|
| Marker recognition | At least 11 of 12 captures per phone detect all four markers with correct IDs | phone1: 9/9 marker-passing | INCOMPLETE |
| Reprojection | Residual ≤ 2 px at 300 dpi on marker-passing captures | 2 of 9 marker-passing captures exceed 2 px | FAIL |
| Bubble recognition | At least 95% correct decisions across all captures | 57/90 (63.33%) | FAIL |
| Package licence | js-aruco2 LICENSE read and package scan recorded under D-020 | js-aruco2 2.0.0; tarball CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB; The runtime application uses only the MIT/BSD detector path; the AForge-derived POSIT files are not imported and are absent from the production bundle. The source package still contains the POSIT files and the bundled AForge.NET LGPL-3.0 notice, so source-distribution obligations remain and specialist legal interpretation is required. No legal clearance is claimed. | CONDITIONAL |
| Dictionary | Dictionary and generator recorded under D-019 | dictionary=ARUCO; generator=js-aruco2 Dictionary.generateSVG; marker=12mm in 20mm reserve | PASS |

## Evidence classes

- Physical device captures: 9
- Synthetic self-check renders (software only, never PASS evidence): 2

## Per-capture measurements

See `measurements.csv`. Synthetic rows are labelled `synthetic_self_check`.

## Notes

- No capture was cropped, enlarged, sharpened or otherwise altered before measurement.
- The original captures remain in this external folder; only anonymised data is used.
- A synthetic render can validate the pipeline but cannot satisfy a real-device criterion.

## Remaining owner actions

- Preserve the failed captures and evaluate the OpenCV.js trigger under D-019 before any recognition change.
