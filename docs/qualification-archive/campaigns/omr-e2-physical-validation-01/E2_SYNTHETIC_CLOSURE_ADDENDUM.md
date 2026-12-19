# E2 Synthetic Closure Addendum

**Milestone:** ZEDU-E2-PHYSICAL-VALIDATION-PREP-01  
**Source campaign:** ZEDU-E2-GENERALIZATION-01  
**Mode:** read-only reconciliation; no prior report rewritten.

## 1. Outcome reconciliation — 17,100 bubbles

| Candidate | Correct | False-filled | False-empty | Review | Unprocessed | Invalid | Sum |
|---|---:|---:|---:|---:|---:|---:|---:|
| C1 fixed t208 | 11,940 | 4,860 | 300 | 0 | 0 | 0 | 17,100 |
| C4 | 16,661 | 0 | 433 | 6 | 0 | 0 | 17,100 |
| E2 | 16,944 | 0 | 2 | 154 | 0 | 0 | 17,100 |

All categories are mutually exclusive and sum exactly to 17,100.

## 2. The six C4 outcomes

The “six unaccounted” C4 outcomes are **review**, not missing or invalid:
- 1 contamination bubble (`E2G-D-07-severe`, Q6:D, localFill 0.0985, contrast -2.20)
- 5 ambiguous erased-mark bubbles (`E2G-D-09-severe` Q31:D; `E2G-H-33-severe` Q2:D, Q31:D, Q36:D, Q41:A)

They are included in C4’s 6-review count. No C4 output is unprocessed or invalid.

## 3. Partition results

| Partition | Bubbles | C1 correct/FF/FE/review | C4 correct/FF/FE/review | E2 correct/FF/FE/review |
|---|---:|---|---|---|
| Development | 5,775 | 4,030 / 1,645 / 100 / 0 | 5,630 / 0 / 143 / 2 | 5,723 / 0 / 1 / 51 |
| Validation | 5,625 | 3,930 / 1,595 / 100 / 0 | 5,475 / 0 / 150 / 0 | 5,575 / 0 / 0 / 50 |
| Locked holdout | 5,700 | 3,980 / 1,620 / 100 / 0 | 5,556 / 0 / 140 / 4 | 5,646 / 0 / 1 / 53 |

The 12 locked-holdout sources were part of the new dataset created after E2 was frozen; E2 source was not changed or tuned during the campaign.

## 4. Source and partition integrity
- 36 unique source IDs; 108 images; 17,100 bubbles.
- 12 sources per partition; every partition contains genuine, contamination and ambiguous classes.
- No source appears in more than one partition.
- All 108 image hashes match their manifests.
- C4 and E2 source hashes are unchanged:
  - E2: `806EDA667F565406D68D04B5B55A1404DFFB791C4DA9292863D510F59278EEB5`
  - C4: `918C869AAEEE589D1C040372B61131E994C19CFBF35E43B480DD2DEFE7DD6371`

## 5. Hash verification
- Final E2 report SHA-256: **`864B86367E88E017F0FC1CFBCDAB1A6348AAB91C5C8A2412A7A852DD9E05229D`** — matches the requested value.
- Prior E2 hash and final report were not rewritten; this is an addendum.

## 6. Decision
Synthetic evidence closure: **PASS for reconciliation and integrity**. The synthetic result remains:

`A. STRONG SYNTHETIC GENERALISATION PASS`

This does not authorize production deployment or physical validation claims.
