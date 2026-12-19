# ZEDU-OMR-CRP-01 — Phase 5.3 Candidate Comparison Report

**Evidence class:** `synthetic_diagnostic`  
**Path:** actual production QR/ADM/ArUco/registration, with candidate-specific bubble measurement only.  
**No duration metric is used.**

## 1. Inputs
Eight P53 base identities; 50 questions × 4 options = 200 bubbles each; 1,600 bubbles total. Double-mark/crossed-out cases excluded.

## 2. Aggregate results

| Candidate | Bubbles | Correct | False-filled | False-empty | Review | Accuracy |
|---|---:|---:|---:|---:|---:|---:|
| production baseline (`decodeSheet`) | 1,600 | 1,300 | 150 | 150 | 0 | 81.25% |
| `localbg-t128` | 1,600 | 1,600 | 0 | 0 | 0 | 100.00% |

## 3. Per-base results

| Base | Baseline error | Candidate error |
|---|---|---|
| P53-BASE-01 clean allA | none | none |
| P53-BASE-02 clean allB | none | none |
| P53-BASE-03 light marks | 50 false-empty | none |
| P53-BASE-04 light marks + mild degradation | 50 false-empty | none |
| P53-BASE-05 severe answer shadow | 150 false-filled | none |
| P53-BASE-06 moderate shadow | none | none |
| P53-BASE-07 noise | none | none |
| P53-BASE-08 very light + mild degradation | 50 false-empty | none |

## 4. Stage success
- QR M00: 8/8
- ADM template: 8/8
- Four actual ArUco markers: 8/8
- Homography/registration: 8/8
- Production baseline decode: 8/8

## 5. Interpretation
- `localbg-t128` removes the observed false-empty and false-filled diagnostic failures on these synthetic sheets while preserving clean performance.
- The baseline’s severe-shadow false-filled and light-mark false-empty are reproduced through the actual production path, not the historical sampler.
- This is not formal validation, a frozen-holdout result or physical evidence. The sample is eight synthetic ADM sheets with one template, clean QR/markers, and no perspective/rotation stress.
- Candidate results are not production acceptance and must not be promoted.

## 6. Evidence
`runs/p53-01..08/result.json`, `truth.json`, `sheet.ppm`; aggregate derived from those records.
