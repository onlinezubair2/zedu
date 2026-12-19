# ZEDU-OMR-CRP-01 — Phase 5.9 Combined Upstream Degradation Matrix

**No duration metric is used.**

| Group | Runs | QR | 4 markers | Registration | Evaluable |
|---|---:|---:|---:|---:|---:|
| QR shape/position | 4 | 1 | 4 | 1 | 1 |
| Marker shape/position | 4 | 4 | 4 | 4 | 4 |
| Resampling/quantization | 4 | 1 | 1 | 1 | 1 |
| Independent P59 bases | 4 | 3 | 3 | 3 | 3 |
| Combined upstream+answer | 2 | 0 | 0 | 0 | 0 |
| **P59 total** | **18** | **9** | **12** | **9** | **9** |

## Failure ordering
- QR failure blocks ADM and registration.
- Marker detection below four blocks registration.
- Registration failure blocks recognition.
- Combined upstream failures are retained as `not evaluable`; they are not recognition successes.
