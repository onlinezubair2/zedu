# ZEDU-OMR-CRP-01 — Phase 5.7 Combined Upstream Degradation Matrix

**No duration metric is used.**

| Family | Runs | QR pass | 4 markers | Registration | Evaluable |
|---|---:|---:|---:|---:|---:|
| QR occlusion 25/35/45% | 3 | 0 | 3 | 0 | 0 |
| QR low contrast/blur/noise | 3 | 3 | 3 | 3 | 3 |
| Marker occlusion 1/2 | 2 | 2 | 0 | 0 | 0 |
| Marker blur/low contrast/noise | 3 | 3 | 3 | 3 | 3 |
| P57 independent answer-area bases | 4 | 4 | 4 | 4 | 4 |
| P56 snapshot-equivalence bases | 4 | 4 | 4 | 4 | 4 |

## Causal separation
- QR failure blocks ADM and registration.
- Marker failure blocks registration.
- Registration failure blocks recognition evaluation.
- Answer-area degradation is evaluated only after upstream success.
No upstream failure was counted as a bubble-recognition event.
