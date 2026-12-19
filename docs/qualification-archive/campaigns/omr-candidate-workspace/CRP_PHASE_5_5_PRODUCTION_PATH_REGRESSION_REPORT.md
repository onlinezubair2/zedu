# ZEDU-OMR-CRP-01 — Phase 5.5 Production-Path Regression Report

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Scope
16 synthetic production-path runs:
- 12 P54 regression fixtures covering S50/S100/S150/S200, clean, light, shadow, rotation, perspective, blur, contrast and noise.
- 4 new P55 independent S200 base identities.
- Actual `decodeSheetQr` → ADM → actual ArUco detection → homography → production centers → baseline/candidate routing.

## 2. Stage success
| Stage | Success |
|---|---:|
| QR found | 16/16 |
| M00 decoded | 16/16 |
| ADM resolved | 16/16 |
| Four markers | 16/16 |
| Registration | 16/16 |
| Baseline evaluable | 16/16 |
| Candidate evaluable | 16/16 |

## 3. Bubble results
| Candidate | Bubbles | Correct | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|---:|
| production baseline | 9,200 | 6,900 | 1,050 | 1,250 | 0 | 2,300 |
| `localbg-masked-v3` | 9,200 | 9,200 | 0 | 0 | 0 | 0 |

Question-level:
- Baseline: 700/2,300 exactly correct.
- Candidate: 2,300/2,300.

## 4. Per template
- S50: baseline 400/600; candidate 600/600.
- S100: baseline 1,000/1,200; candidate 1,200/1,200.
- S150: baseline 900/1,800; candidate 1,800/1,800.
- S200: baseline 2,000/2,400; candidate 2,400/2,400.
- New independent S200 bases: baseline 2,600/3,200; candidate 3,200/3,200.

## 5. Interpretation
The corrected candidate resolves the S200 false-empty failure without introducing false-filled decisions in this matrix. This remains synthetic diagnostic evidence; no formal acceptance, physical validity or production readiness is claimed.
