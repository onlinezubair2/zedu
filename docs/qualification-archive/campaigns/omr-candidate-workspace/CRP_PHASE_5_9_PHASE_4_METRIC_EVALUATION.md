# ZEDU-OMR-CRP-01 — Phase 5.9 Phase 4 Metric Evaluation

**No duration metric is used.**  
**Formal acceptance:** **NOT EVALUABLE**.

## 1. P59 units
- 18 base identities/runs; 9 recognition-evaluable.
- 4,400 evaluated bubbles.
- 9 upstream failures; no review/unreadable outcomes in evaluable records.

## 2. Bubble metrics
| Candidate | Correct | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|
| baseline | 4,100 | 0 | 300 | 0 | 300 |
| immutable v3 snapshot | 4,400 | 0 | 0 | 0 | 0 |

- Baseline false-empty rate: 300/4,400.
- Candidate false-filled/false-empty: 0.
- Review rate: 0.
- Upstream failures: 9/18; not recognition events.

## 3. Cumulative
- Prior cumulative: 37 bases/19,000 bubbles.
- P59 adds: 9 evaluable bases/4,400 bubbles.
- Cumulative: 46 bases/23,400 bubbles; baseline 21,350 correct + 2,050 false-empty; snapshot 23,400 correct.

Formal acceptance remains `NOT EVALUABLE`; no physical/holdout evidence and not statistical sufficiency.
