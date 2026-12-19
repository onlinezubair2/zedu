# ZEDU-OMR-CRP-01 — Phase 5.8 Marker Resampling and Shadow Report

**No duration metric is used.**

| Base | Marker condition | Detected | Registration | Evaluable |
|---|---|---:|---|---|
| P58-MK-04 | marker-region shadow | 4 | pass | yes |
| P58-MK-05 | marker blur3 | 4 | pass | yes |
| P58-MK-06 | marker lowcontrast30 | 4 | pass | yes |
| P58-MK-08 | partial occlusion + perspective | 4 | pass | yes |
| P58-MK-07 | marker noise80 | 1 | fail | no |

## Findings
- Tested marker-region shadow, blur3, low contrast30 and perspective+partial occlusion did not defeat detection.
- Strong noise did defeat enough markers to fail registration.
- Detection failure and registration failure are recorded separately; the upstream failure is not a bubble-recognition result.
- Compression/resampling beyond these synthetic modes remains uncharacterized.
