# ZEDU-OMR-CRP-01 — Phase 5.2 Candidate Comparison Report

**Evidence class:** `synthetic_diagnostic`  
**Candidates:** `baseline-t128`, `localbg-t128`  
**No duration metric is used.**

## 1. New independent base configurations
Eight new P52 base configurations were generated and evaluated with the same fixture set for both candidates. Double-mark/crossed-out cases excluded.

| Run | Base count | Bubbles | False-filled | False-empty | Review | Accuracy |
|---|---:|---:|---:|---:|---:|---:|
| baseline-t128, P52 | 8 | 1,250 | 0 | 55 | 0 | 95.60% |
| localbg-t128, P52 | 8 | 1,250 | 0 | 0 | 0 | 100.00% |

Per-base baseline failures:
- `P52-BASE-01`: 5 false-empty
- `P52-BASE-03`: 25 false-empty
- `P52-BASE-07`: 25 false-empty
- all other new bases: 0 false-filled / 0 false-empty

`localbg-t128` produced 0 false-filled, 0 false-empty and 0 review on all eight new configurations.

## 2. Prior seed-block results (same localbg implementation)
These are older derivatives of the same seven stress base identities, not independent base diversity.

| Run | Sheets | Bubbles | False-filled | False-empty | Review | Accuracy |
|---|---:|---:|---:|---:|---:|---:|
| baseline-t128, seed block 1 | 7 | 1,075 | 0 | 55 | 0 | 94.88% |
| localbg-t128, seed block 1 | 7 | 1,075 | 0 | 0 | 0 | 100.00% |
| baseline-t128, seed block 2 | 7 | 1,075 | 0 | 55 | 0 | 94.88% |
| localbg-t128, seed block 2 | 7 | 1,075 | 0 | 0 | 0 | 100.00% |

## 3. Interpretation
- The local-background candidate removes the baseline false-empty signal on the eight new synthetic configurations and on the earlier seed blocks.
- The result is **not** independent validation: the P52 bases share the same synthetic renderer/layout family.
- The result is **not** production-path evidence: no QR/ADM/ArUco/registration path was exercised.
- The result is **not** a frozen-holdout or physical result.
- There is no review-routing burden in these diagnostic runs, but that does not prove safe review behavior on real ambiguity.
- The candidate has not been frozen; its code/config identity changed during Phase 5.2.

## 4. Safety observations
- Baseline errors were false-empty, not false-filled, on this set.
- The candidate did not trade false-empty for false-filled in these runs.
- No unreadable/processing failure was observed in the candidate harness.
- These observations are limited to synthetic images and the historical sampler.

## 5. Conclusion
`localbg-t128` is a promising **synthetic diagnostic** candidate. It is not a validated or production-ready candidate, and no acceptance decision is made.
