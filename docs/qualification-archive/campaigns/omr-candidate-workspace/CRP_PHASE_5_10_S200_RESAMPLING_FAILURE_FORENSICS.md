# ZEDU-OMR-CRP-01 — Phase 5.10 S200 Resampling Failure Forensics

**No duration metric is used.**

| S200 condition | QR | Markers | Registration | Recognition |
|---|---|---:|---|---|
| no resample | pass | 4 | pass | evaluable |
| resample 0.85 | pass | 1 | fail | not reached |
| resample 0.70 | fail | 1 | fail | not reached |
| resample 0.35 (P59) | fail | 1 | fail | not reached |
| resample 0.70 + answer degradation (P59) | fail | 1 | fail | not reached |

## Finding
The S200 resampling failures are upstream: marker detection fails first at 0.85; QR fails at 0.70 and below. They are not evidence of an S200 answer-recognition or local-background defect.

The S200 local-background correction from Phase 5.5 remains relevant only for evaluable S200 fixtures; no candidate change is made.
