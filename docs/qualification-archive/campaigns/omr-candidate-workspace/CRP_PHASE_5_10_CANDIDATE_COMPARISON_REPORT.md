# ZEDU-OMR-CRP-01 — Phase 5.10 Candidate Comparison Report

**No duration metric is used.**

- Candidate `candidates/localbg-masked-v3.mjs` remains unchanged at `E85A1DED0F02C8BDAB9292FB2803A735B8A6CF7D729705A0FA000E702880A54B`.

## P60 evaluable
| Candidate | Bubbles | Correct | False-filled | False-empty | Review |
|---|---:|---:|---:|---:|---:|
| baseline | 2,000 | 1,500 | 0 | 500 | 0 |
| immutable v3 | 2,000 | 2,000 | 0 | 0 | 0 |

New P60 bases: baseline 500 false-empty; snapshot 0.

## Upstream
Resampling 0.85 fails marker detection/registration; 0.70 and below fail QR and markers. These are not candidate recognition failures and are not counted in accuracy. The S200 resampling failure is upstream, not the Phase 5.5 local-background defect.

Candidate remains unfrozen; no correction authorized.
