# ZEDU-OMR-CRP-01 — Phase 5.8 Combined Upstream Degradation Matrix

**No duration metric is used.**

| Group | Runs | QR | 4 markers | Registration | Evaluable |
|---|---:|---:|---:|---:|---:|
| P58 answer-area bases | 4 | 4 | 4 | 4 | 4 |
| P58 QR edge/contrast/blur/noise/rotation | 8 | 8 | 8 | 8 | 8 |
| P58 marker partial occlusion/shadow/blur/contrast | 7 | 7 | 7 | 7 | 7 |
| P58 marker noise80 | 1 | 1 | 0 | 0 | 0 |
| P57 center QR occlusion | 3 | 0 | 3 | 0 | 0 |
| P57 marker occlusion (full center) | 2 | 2 | 0 | 0 | 0 |
| P57 QR/marker pass conditions | 6 | 6 | 6 | 6 | 6 |

## Separation
- QR failure blocks ADM/registration.
- Marker/registration failure blocks recognition.
- Answer-area evaluation occurs only after upstream success.
- No upstream failure is counted as a recognition success or as a correct/incorrect bubble.
