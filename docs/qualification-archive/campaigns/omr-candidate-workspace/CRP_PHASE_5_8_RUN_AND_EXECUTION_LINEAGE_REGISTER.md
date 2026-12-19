# ZEDU-OMR-CRP-01 — Phase 5.8 Run and Execution Lineage Register

**No duration metric is used.**

| Family | Runs | Independent bases | Evaluable | Purpose |
|---|---:|---:|---:|---|
| Phase 5.7 snapshot equivalence | 4 | 0 new (P56 01–04) | 4 | v3 equivalence |
| Phase 5.7 P57 answer-area | 4 | 4 | 4 | independent generalization |
| Phase 5.7 QR/marker probes | 11 | 11 | 6 | upstream boundaries |
| Phase 5.8 P58 answer-area | 4 | 4 | 4 | new independent generalization |
| Phase 5.8 P58 QR probes | 8 | 8 | 8 | edge/contrast/blur/noise/rotation |
| Phase 5.8 P58 marker probes | 8 | 8 | 7 | partial occlusion/shadow/resampling |
| **Total** | **39** | **35 new + 4 repeat** | **33** | synthetic diagnostic |

- P58-MK-07 failed upstream (1 marker); it is not recognition-evaluable.
- P56 equivalence runs are repeated comparisons, not new independent bases.
- All runs link to `runs/<run>/result.json`, `truth.json`, `sheet.ppm`.
