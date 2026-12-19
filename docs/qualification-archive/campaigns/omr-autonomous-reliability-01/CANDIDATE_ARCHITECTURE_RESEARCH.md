# Candidate Architecture Research

All candidates are isolated implementations in `candidates/evaluate-candidates.mjs`; production modules are imported read-only. Dataset: 16 source sheets / 48 variants, with source-level tuning, validation, holdout and stress partitions.

## Candidates

| ID | Approach | Actual result (48 images / 6,600 bubbles) |
|---|---|---|
| C0 | Production baseline | Read-only reference; no production result was modified or promoted. |
| C1 | Fixed inner fill, t208, bands 0.09/0.14 | 4,980 correct; 1,570 false-filled; 50 false-empty; 0 review |
| C2 | Local background normalization | 6,523 correct; 1 false-filled; 75 false-empty; 1 review |
| C3 | Per-sheet Otsu threshold | 5,785 correct; 526 false-filled; 275 false-empty; 14 review |
| C4 | Multi-region local background + contrast | **6,523 correct; 0 false-filled; 75 false-empty; 2 review** |
| C5 | Spatial/center feature | 4,980 correct; 1,570 false-filled; 50 false-empty; 0 review |
| C6 | Uncertainty-aware three-way | 6,522 correct; 0 false-filled; 51 false-empty; 27 review |
| C7 | Aggressive quality gate | 424 correct; 0 false-filled; 0 false-empty; 6,176 review |
| C8 | C2 + C5 hybrid | 4,930 correct; 1 false-filled; 25 false-empty; 1,644 review |
| C9 | Local Otsu-like independent | 6,521 correct; 1 false-filled; 18 false-empty; 60 review |

## Ranking (diagnostic, not a production ranking)
1. **C4 — multi-region**: best balance, zero false-filled, limited review.
2. **C2 — local background**: nearly identical, marginally more false-filled and fewer review.
3. **C9 — local Otsu-like**: low false-filled but 60 review.
4. **C6 — uncertainty**: low false-filled but more false-empty/review.
5. **C8 — hybrid**: over-routes to review on the current feature thresholds.
6. **C7 — quality gate**: unacceptable review rate; it hides rather than solves ambiguity.
7. **C3 — per-sheet Otsu**: substantial false-empty and false-filled.
8. **C1/C5 — fixed/spatial control**: high false-filled; no review.

## Selected candidate
`C4-multi-region` was selected from tuning+validation only and frozen in `experiments/frozen-evaluations/selection.json`.

## Fresh locked holdout
The locked holdout was generated **after** selection from 4 new sources / 12 images / 1,950 bubbles:
- C1 fixed: 1,428 correct, **515 false-filled**, 0 false-empty, 7 review.
- C4: 1,929 correct, **0 false-filled**, 0 false-empty, 21 review.

This is evidence that C4 generalizes to this new synthetic source set. It is **not** production validation and has not been tested on physical images.

## Key trade-off
C4 eliminates false-filled outcomes in the new dataset but routes 1.1% of bubbles to review. C2/4 still produce false-empty on the erased tuning source (75), showing that local-background normalization can be too conservative for faint marks. The candidate cannot be promoted without separate owner authorization and physical validation.
