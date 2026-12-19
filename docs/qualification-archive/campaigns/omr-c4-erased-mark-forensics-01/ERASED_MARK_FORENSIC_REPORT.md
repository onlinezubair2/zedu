# C4 Erased-Mark Failure Investigation

**Milestone:** ZEDU-C4-ERASED-MARK-FORENSICS-01  
**Dataset:** six-source generalization set, 18 images, 2,775 bubbles  
**C4:** frozen; no source/configuration change  
**Production/Git:** untouched

## 1. Outcome reconciliation

| Candidate | Bubbles | Correct | Incorrect | Review | False-filled | False-empty | Unprocessed | Invalid |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| C1 fixed t208 | 2,775 | 1,960 | 815 | 0 | 765 | 50 | 0 | 0 |
| C4 multi-region | 2,775 | 2,627 | 146 | 2 | 0 | 146 | 0 | 0 |

The 50 C1 outcomes previously described as “unaccounted” are the C1 false-empty outcomes inside the 815 incorrect count. The two C4 outcomes are review, not unaccounted; 2,627 correct + 146 incorrect + 2 review = 2,775. There are no unprocessed/invalid records. See `GENERALIZATION_OUTCOME_RECONCILIATION.json`.

## 2. Failure concentration

All **146** C4 false-empty outcomes are on `GEN-H-01`, the erased-mark source:
- clean: 50
- moderate: 50
- severe: 46

No other source or mark family produced a C4 false-empty in this set. The one C4 review is on `GEN-H-01`/uneven context; see ledger.

## 3. Feature evidence

False-empty bubbles on `GEN-H-01`:
- C4 `localFill`: min 0.0633, median 0.0797, max 0.0868 — all below C4’s `0.09` empty boundary.
- C4 `contrast`: min 16.18, median 24.08, max 32.61 — **above** the `contrast >= 10` gate; the minimum-contrast gate is not the direct cause.
- `fillAt208` (C1 inner fill): median **0.9156**, p90 **1.0** — the image still contains strong graphite signal under the fixed absolute threshold.
- Background std: median 45.8, p90 60.3 — high local background variation.
- C1 on the same 146 bubbles: 96 C1-correct marked, 50 C1-empty; none review.

**Dominant mechanism:** C4’s local cut `bgMean - max(8, 0.8*bgStd)` becomes too low when the ring background variance is high. Faint but genuine graphite remains above the fixed 208 threshold but falls below the adaptive local cut, so C4 calls it empty. This is a **background-variance absorption / local-cut conservatism** failure, not a contrast-gate failure.

## 4. Categories

- Truly empty: 2,295
- Clearly filled: 333
- Faint erased false-empty: **146**
- Ambiguous review: 1
- Invalid/unprocessed: 0

Ground truth was not changed. The 146 are genuine filled labels; no label was reclassified as empty to make the metrics look better.

## 5. Controlled experiments

All variants are separate experimental decision rules; frozen C4 is unchanged.

| Variant | Generalization FF / FE / review | Historical FF / FE / review |
|---|---|---|
| C4 baseline | 0 / 146 / 2 | 0 / 0 / 0 |
| V1 local-cut 0.7 | 0 / 106 / 24 | 0 / 0 / 58 |
| V2 local-cut 0.6 | 0 / 100 / 5 | 0 / 0 / 1,494 |
| V3 local-cut 0.5 | 0 / 69 / 62 | 0 / 0 / 3,075 |
| V4 fixed cut 8 | 0 / 0 / 103 | 0 / 0 / 4,309 |
| V5 fill208 fallback marked | 764 / 50 / 2 | 386 / 0 / 0 |
| V6 fill208 fallback review | 0 / 50 / 862 | 0 / 0 / 386 |
| **E2 variance fallback** | **0 / 0 / 52** | **0 / 0 / 0** |

No tested variant removes the erased false-empty while preserving both historical false-filled robustness and acceptable review workload:
- Lowering the local-cut multiplier helps but still leaves 69–106 false-empty and increases historical review.
- Fixed-cut 8 removes generalization false-empty but raises historical review to 4,309/47,000 (9.2%).
- Fallback-to-marked reintroduces historical false-filled (386).
- Fallback-to-review avoids false-filled but routes 862/2,775 (31%) of the new set to review.

## 6. Historical robustness

The historical stress corpus still passes at C4 baseline (47,000 correct, 0 FF/FE/review). Any sensitivity change trades against historical review or reintroduces false-filled. See `HISTORICAL_ROBUSTNESS_CROSSCHECK.json`.

## 7. Review-policy implication

The 146 genuine marks should **not** silently become empty. If C4 cannot classify them, the safe operational outcome is review, not empty. V6 demonstrates the cost: 862 review rows in 2,775 bubbles (31.1%) on the generalization set, versus 146 silent false-empty. A production decision must balance examination integrity against manual review; the current C4 behavior is unsafe for these erased marks.

## 8. Decision

**A. The erased-mark failures have a reproducible, well-supported cause.**  
The cause is local background variance inflating the adaptive cut, suppressing faint genuine graphite despite high fixed-threshold evidence and adequate contrast.

**B. A separate experimental approach now shows promise without sacrificing historical robustness.**  
E2 keeps frozen C4 and adds two image-derived fallback rules:
- C4 empty + fixed fill >= 0.14 + contrast >= 5 → marked.
- C4 empty + fixed fill >= 0.06 + contrast >= 15 → review.

E2 result: **0 false-filled / 0 false-empty / 52 review (1.87%)** on the six-source set and **0 / 0 / 0** on the historical set. It is promising but not production-validated. V4/V5/V6 remained unacceptable.

**C. The problem remains unresolved for a production-safe fix.**  
A new candidate must distinguish faint genuine marks from empty paper using additional image evidence, and must be validated on historical, factory, locked-holdout, six-source and physical data separately.

No production readiness or candidate promotion is claimed.
