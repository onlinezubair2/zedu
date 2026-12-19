# ZEDU-OMR-CRP-01 — Phase 5.4 Phase 4 Metric Evaluation

**Evidence class:** `synthetic_diagnostic`  
**No duration metric is used.**  
**Formal acceptance:** **NOT EVALUABLE** — no physical/holdout population and insufficient independent bases.

## 1. Aggregate bubble metrics (6,000 bubbles)

| Candidate | Correct automatic | False-filled | False-empty | Review | Silent errors | Automatic accuracy |
|---|---:|---:|---:|---:|---:|---:|
| production baseline | 4,300 | 1,050 | 650 | 0 | 1,700 | 71.67% |
| `localbg-t128` | 5,616 | 0 | 384 | 0 | 384 | 93.60% |

- Silent-error rate over automatic decisions: baseline 1,700/6,000 = 28.33%; candidate 384/6,000 = 6.40%.
- Review rate: 0/6,000 both.
- Unreadable/upstream failures: 0 in this matrix; all 12 passed QR/ADM/markers/registration.
- Missing/invalid truth: none in the evaluated sets.

## 2. Per-template

| Template | Bubbles | Baseline correct | Baseline FF/FE | Candidate correct | Candidate FF/FE |
|---|---:|---:|---:|---:|---:|
| S50 | 600 | 400 | 150/50 | 600 | 0/0 |
| S100 | 1,200 | 1,000 | 0/200 | 1,200 | 0/0 |
| S150 | 1,800 | 900 | 900/0 | 1,800 | 0/0 |
| S200 | 2,400 | 2,000 | 0/400 | 2,016 | 0/384 |

## 3. Worst base identities
- Baseline worst: P54-BASE-07 and P54-BASE-11, each 450 false-filled / 600 bubbles.
- Candidate worst: P54-BASE-08 and P54-BASE-12, each 192 false-empty / 800 bubbles.
- Best: clean/rotation cases; both candidates often 100%.

## 4. Question level
- Baseline: 500/1,500 questions exactly correct.
- Candidate: 1,116/1,500.
- Candidate's remaining 384 bubble errors aggregate to 384 question-level failures on S200.

## 5. Contract interpretation
- The candidate does not trade false-filled for false-empty globally, but it **does** regress on S200 light-mark/perspective/rotation cases.
- No existing acceptance threshold is applied because the population is synthetic diagnostic, not physical/frozen holdout. The result is **NOT EVALUABLE** for formal acceptance.
- No statistical sufficiency claim; 12 base identities are insufficient.
