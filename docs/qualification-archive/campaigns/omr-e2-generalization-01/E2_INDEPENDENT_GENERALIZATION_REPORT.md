# E2 Independent Generalisation and False-Positive Challenge

**Milestone:** ZEDU-E2-GENERALIZATION-01  
**Candidate:** E2 frozen; C4 frozen; C1 fixed control  
**Production/Git:** untouched

## 1. Previous result reconciliation

The previous six-source set was reconciled to exactly **2,775** bubbles:
- C1: 1,960 correct + 815 incorrect (765 FF + 50 FE) + 0 review = 2,775
- C4: 2,627 correct + 146 incorrect (146 FE) + 2 review = 2,775
- E2: 2,723 correct + 0 incorrect + 52 review = 2,775

E2 review rate was **52/2,775 = 1.8739%**, matching the reported 1.87%. See `E2_PREVIOUS_RESULT_RECONCILIATION.json`.

## 2. New independent dataset

- **36 new source sheets** (12 development, 12 validation, 12 locked holdout)
- **108 images**: clean, moderate and severe variants
- **17,100 bubble evaluations**
- Each partition contains 4 genuine, 4 contamination and 4 ambiguous sources
- 12 genuine, 12 contamination and 12 ambiguous sources total
- No source reused from historical, factory, locked-holdout or six-source sets
- Source-level partition separation; no source appears in two partitions

## 3. C1 / C4 / E2 comparison

| Candidate | Bubbles | Correct | False-filled | False-empty | Review | Auto accuracy | Review rate |
|---|---:|---:|---:|---:|---:|---:|---:|
| C1 fixed t208 | 17,100 | 11,940 | 4,860 | 300 | 0 | 69.82% | 0% |
| C4 | 17,100 | 16,661 | 0 | 433 | 6 | 97.47% | 0.035% |
| **E2** | **17,100** | **16,944** | **0** | **2** | **154** | **99.99%** | **0.901%** |

E2 reduced C4 false-empty from 433 to 2 while keeping false-filled at zero. All categories sum to 17,100; no unprocessed/invalid rows.

### By challenge class

| Class | Bubbles | C1 FF/FE | C4 FF/FE/review | E2 FF/FE/review |
|---|---:|---|---|---|
| Genuine | 5,700 | 1,510 / 0 | 0 / 0 / 0 | **0 / 0 / 0** |
| Contamination | 5,625 | 1,875 / 0 | 0 / 0 / 1 | **0 / 0 / 1** |
| Ambiguous | 5,775 | 1,475 / 300 | 0 / 433 / 5 | **0 / 2 / 153** |

The 2 residual E2 false-empty are in the ambiguous class; genuine and contamination classes have zero false-empty. E2 leaves one contamination review.

## 4. E2 fallback analysis

- Rule 1 (`C4 empty + fillAt208 >= 0.14 + contrast >= 5`): **0 alone**, **283 overlap**, all 283 correct.
- Rule 2 (`C4 empty + fillAt208 >= 0.06 + contrast >= 15`): **148 alone**, **283 overlap**, all 431 correct.
- No rule produced a false-filled outcome.
- E2 reviews: 154 = 148 rule-2-only + 6 C4 reviews.
- Empty-bubble contamination did **not** satisfy either fallback rule in this dataset.

## 5. Historical robustness cross-check

Historical stress corpus: 320 evaluations / 47,000 bubbles / 281 unique fixtures.

- C4: 47,000 correct / 0 FF / 0 FE / 0 review
- E2: 47,000 correct / 0 FF / 0 FE / 0 review
- Baseline: 42,184 correct / 3,963 FF / 0 FE / 853 review

E2 preserved historical false-filled robustness. This is a retrospective cross-check, not an independent holdout.

## 6. Integrity and leakage controls

- E2 source SHA-256: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`
- C4 source SHA-256: `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371`
- All 108 image hashes verified against their ground-truth manifests.
- Raw candidate outputs were written before metrics: `raw-candidate-outputs.jsonl`.
- Recognition used image-derived geometry and pixels; expected answers were used only after classification for scoring.
- 36 source IDs are unique; variants remain in one partition.
- Existing E2/C4 source files were not modified.

## 7. Limitations

- Synthetic only; no physical device/printer/paper evidence.
- The ambiguous class still has 2 E2 false-empty and 153 review outcomes (2.65% of that class).
- E2 was developed on earlier synthetic data; this set is new but uses the same renderer family.
- No production integration, threshold change or candidate promotion.

## 8. Decision

**A. STRONG SYNTHETIC GENERALISATION PASS.**

E2 preserves false-filled robustness, materially reduces false-empty outcomes (C4 433 → E2 2), and maintains a low review burden (0.901%) across 36 independently partitioned source sheets and 17,100 bubbles. This is not production or physical validation.