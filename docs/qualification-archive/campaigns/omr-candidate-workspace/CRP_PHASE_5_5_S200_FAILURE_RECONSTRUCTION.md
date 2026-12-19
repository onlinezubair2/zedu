# ZEDU-OMR-CRP-01 — Phase 5.5 S200 Failure Reconstruction

**No duration metric is used.**

## 1. Confirmation
The 384 false-empty outcomes are exactly:

- `P54-BASE-08`: 192 false-empty
- `P54-BASE-12`: 192 false-empty

Both are `tpl-ADM-S200-v1`, all-D pattern, 50 questions × 4 options = 800 bubbles; no false-filled and no review.

## 2. Failure observations
Reruns `P55-S200-08-orig` and `P55-S200-12-orig` preserve the same 192 each.

Representative failed bubbles in P54-BASE-08:
| Q | Option | Truth | Predicted | Fill | Local bg mean | bg std | Threshold |
|---:|---|---|---|---:|---:|---:|---:|
| 2 | D | filled | empty | 0 | 209.94 | 76.43 | 133.51 |
| 3 | D | filled | empty | 0 | 209.80 | 75.31 | 134.49 |
| 4 | D | filled | empty | 0 | 197.41 | 70.24 | 127.18 |
| 5 | D | filled | empty | 0 | 189.29 | 67.65 | 121.63 |

The light marks are 150/170 gray; the local threshold fell to ~121–140, below the mark intensity, so the marks were classified empty. The interior fill was 0 because the marks were not below that threshold.

## 3. Why the thresholds collapsed
The annulus used by the original estimator (`1.30r–1.75r`) overlaps/incorporates neighboring filled bubbles and other dark content. The background mean is pulled down to ~190–212 and the standard deviation rises to 65–76, producing a very low threshold.

This is an **annulus contamination / local-background estimator** failure, not a QR, marker, registration or coordinate failure. The same failure appears under perspective (08) and rotation/global noise (12).

## 4. Baseline behavior
The production baseline uses threshold 128; the light marks are also missed there (200 false-empty per base). The candidate originally improved S50/S100/S150 but did not fix S200.

## 5. Evidence
- `runs/P55-S200-08-orig/result.json`
- `runs/P55-S200-12-orig/result.json`
- Per-bubble `candidateDetails` in both.
