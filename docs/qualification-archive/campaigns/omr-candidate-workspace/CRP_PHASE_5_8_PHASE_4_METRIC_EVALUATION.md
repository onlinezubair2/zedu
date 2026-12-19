# ZEDU-OMR-CRP-01 — Phase 5.8 Phase 4 Metric Evaluation

**No duration metric is used.**  
**Formal acceptance:** **NOT EVALUABLE**.

## 1. Units
- 20 P58 base identities/runs; 19 recognition-evaluable; 1 upstream failure.
- 9,400 evaluated bubbles.
- No review or unreadable outcomes in evaluable records.

## 2. Bubble metrics
| Candidate | Correct automatic | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|
| baseline | 8,900 | 0 | 500 | 0 | 500 |
| immutable v3 snapshot | 9,400 | 0 | 0 | 0 | 0 |

- Baseline false-empty rate: 500/9,400.
- Candidate false-filled/false-empty: 0.
- Review rate: 0/9,400.
- Silent-error rate: baseline 500/9,400; snapshot 0.
- Upstream failure: P58-MK-07; not a recognition event.

## 3. Cumulative reconciliation
- Phase 5.7 14/7,000 was a subset; corrected cumulative P56+P57 unique = 18 bases/9,600 bubbles.
- P58 adds 19 evaluable bases/9,400 bubbles.
- Full cumulative evaluable set: 37 bases/19,000 bubbles; baseline 17,250 correct/1,750 false-empty; snapshot 19,000 correct/0 false-empty.

## 4. Acceptance
Formal acceptance remains `NOT EVALUABLE`: synthetic diagnostic only, no frozen holdout/physical evidence, and 37 bases are not statistical sufficiency. Existing thresholds unchanged.
