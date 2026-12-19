# ZEDU-OMR-CRP-01 — Phase 5.7 Phase 4 Metric Evaluation

**No duration metric is used.**  
**Formal acceptance:** **NOT EVALUABLE**.

## 1. Units
- 19 base identities/runs; 14 recognition-evaluable; 5 upstream failures.
- 7,000 evaluated bubbles.
- No review or unreadable outcomes; upstream failures retained separately.

## 2. Bubble metrics
| Candidate | Correct automatic | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|
| production baseline | 6,050 | 0 | 950 | 0 | 950 |
| immutable v3 snapshot | 7,000 | 0 | 0 | 0 | 0 |

- Baseline false-empty rate: 950/7,000.
- Snapshot false-filled/false-empty: 0.
- Review rate: 0/7,000.
- Silent-error rate: baseline 950/7,000; snapshot 0.
- Upstream failures: 5/19 base identities; not recognition events.

## 3. Per-template/new bases
- Independent P57 bases: baseline 1,500 correct + 500 false-empty; snapshot 2,000 correct.
- All four ADM templates passed upstream on the evaluable bases.

## 4. Acceptance
Formal acceptance remains `NOT EVALUABLE`: synthetic diagnostic, no frozen holdout or physical evidence, and the upstream-failure population is not statistically sufficient. Existing thresholds are unchanged.
