# ZEDU-OMR-CRP-01 — Phase 5.6 Phase 4 Metric Evaluation

**No duration metric is used.**  
**Formal acceptance:** **NOT EVALUABLE**.

## 1. Units
- 10 base identities; 8 recognition-evaluable.
- 4,600 evaluated bubbles; 2 upstream failures (QR, markers/registration) excluded from recognition denominators but retained in stage accounting.
- No review or unreadable outcomes.

## 2. Bubble metrics
| Candidate | Correct automatic | False-filled | False-empty | Review | Silent errors |
|---|---:|---:|---:|---:|---:|
| baseline | 3,850 | 0 | 750 | 0 | 750 |
| `localbg-masked-v3` | 4,600 | 0 | 0 | 0 | 0 |

- Baseline false-empty rate: 750 / 4,600 = 16.30%.
- Candidate false-empty/false-filled: 0.
- Review rate: 0/4,600 both.
- Silent-error rate: baseline 750/4,600; candidate 0.
- Upstream failures: 2/10 base identities; not recognition events.

## 3. Per-base
- Baseline errors only on light-mark bases P56-02/03/04/09/10; candidate 0 on all evaluable bases.
- No false-filled in the evaluable P56 set.
- Worst candidate result: 0 errors across all eight evaluable bases.

## 4. Acceptance
Existing Phase 4 thresholds are not applied as acceptance because this is synthetic diagnostic evidence, no frozen holdout/physical corpus exists, and 8 evaluable synthetic bases are not sufficient. Formal acceptance remains `NOT EVALUABLE`.
