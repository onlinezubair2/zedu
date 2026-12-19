# ZEDU-OMR-CRP-01 — Phase 5.5 Phase 4 Metric Evaluation

**Evidence class:** `synthetic_diagnostic`  
**Formal acceptance:** **NOT EVALUABLE**  
**No duration metric is used.**

## 1. Units
- 16 base identities/derivatives? Independent base identities: 12 P54 regression base identities + 4 new P55 S200 identities = **16 base identities**.
- 9,200 bubble events; 2,300 question events.
- No upstream failures; no unreadable outcomes; no review outcomes.

## 2. Bubble metrics
| Candidate | Correct automatic | False-filled | False-empty | Review | Silent errors | Automatic accuracy |
|---|---:|---:|---:|---:|---:|---:|
| baseline | 6,900 | 1,050 | 1,250 | 0 | 2,300 | 75.00% |
| `localbg-masked-v3` | 9,200 | 0 | 0 | 0 | 0 | 100.00% |

- False-filled rate: baseline 1,050 / 9,200; candidate 0/9,200.
- False-empty rate: baseline 1,250 / 9,200; candidate 0/9,200.
- Review rate: 0/9,200 both.
- Silent-error rate over automatic decisions: baseline 2,300/9,200; candidate 0.
- Unreadable/missing truth: none in evaluated records.

## 3. Question metrics
- Baseline: 700/2,300 exact.
- Candidate: 2,300/2,300 exact.
- Question review: 0 both.

## 4. Per-base/worst
- Baseline worst: P54-BASE-07 and P54-BASE-11, each 450 false-filled / 600 bubbles.
- Baseline S200 light cases: 200 false-empty / 800.
- Candidate worst: 0 false-filled/false-empty in all 16 runs.

## 5. Formal thresholds
Existing Phase 4 thresholds are **not** applied as acceptance because:
- this is a synthetic diagnostic population;
- no frozen global holdout exists;
- no physical/institutional evidence exists;
- 16 synthetic base identities are not statistical sufficiency.

Formal physical/commercial acceptance remains **NOT EVALUABLE**. No threshold was changed.
