# ZEDU-OMR-CRP-01 — Phase 5.4 Candidate Comparison Report

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**

## 1. Aggregate
| Candidate | Bases | Bubbles | Correct | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| production baseline | 12 | 6,000 | 4,300 | 1,050 | 650 | 0 | 1,700 |
| `localbg-t128` | 12 | 6,000 | 5,616 | 0 | 384 | 0 | 384 |

## 2. Category outcome
| Category | Baseline | Candidate | Verdict |
|---|---|---|---|
| Clean S50/S100/S150/S200 | 100% | 100% | persisted |
| S50 light marks + 4° rotation | 50 FE | 0 | persisted improvement |
| S100 light marks + 6° rotation | 100 FE | 0 | persisted improvement |
| S100 light marks + contrast/global noise | 100 FE | 0 | persisted improvement |
| S50 severe shadow + blur | 150 FF | 0 | persisted improvement |
| S150 severe shadow + perspective | 450 FF | 0 | persisted improvement |
| S150 severe shadow + rotation/perspective/blur | 450 FF | 0 | persisted improvement |
| S200 light marks + perspective | 200 FE | **192 FE** | **regressed / unresolved** |
| S200 light marks + rotation/global noise | 200 FE | **192 FE** | **regressed / unresolved** |

## 3. Interpretation
- The candidate improves all S50/S100/S150 cases in this diagnostic matrix.
- It does **not** remove the S200 light-mark failure; it leaves 192 false-empty per affected base. The S200 local-background annulus appears insufficient for this geometry/mark combination, but the exact cause is **unverified**.
- No false-filled was introduced by the candidate.
- No review routing was triggered in these runs; that is not proof of safe review behavior.
- QR/markers/registration succeeded on all 12; the remaining failure is recognition-stage.

## 4. Status
`localbg-t128` is **not yet a generalizable candidate**. It remains unfrozen and should not be proposed for a formal comparison until the S200 regression is investigated and the independent-base count is expanded.
