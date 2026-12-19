# ZEDU-OMR-CRP-01 — Phase 5.5 Local-Background Estimator Forensics

**No duration metric is used.**

## 1. Original estimator
`localbg-t128` uses:
- interior radius `0.70r`;
- background annulus `1.30r–1.75r`;
- threshold `bgMean - max(10, bgStd)`;
- decision through production `mark-confidence` bands.

## 2. Measured problem
On S200 light-mark fixtures the annulus intersects neighboring filled bubbles/outlines. Measured background means fell to **189–212**, standard deviations rose to **65–76**, and thresholds fell to **121–140**. Light marks at 150/170 were not counted, producing false-empty.

## 3. Isolated correction experiments
All on the same P54-BASE-08/12 fixtures:

| Variant | Background treatment | Threshold outcome | Result |
|---|---|---|---|
| original `localbg` | contaminated annulus, margin 10 | 121–140 | 192 false-empty per base |
| masked annulus, margin 10 | excludes other bubble regions | ~227–230 | 4/10 false-filled; false-empty fixed |
| masked annulus, margin 25 | excludes other bubbles, margin 25 | ~215–217 | 0 false-filled / 0 false-empty |

The masked ring raises the background estimate to ~240 and reduces std to ~12. With margin 10, the shadowed empty interior (~229) fell below the threshold; with margin 25, it did not, while light marks 150/170 remained below threshold.

## 4. Conclusion
The failure is annulus contamination by neighboring filled bubbles, compounded by a too-small safety margin for shadowed empty interiors. The correction must:
1. exclude pixels belonging to neighboring bubble regions from the background sample;
2. use a margin that separates light marks from shadowed paper.

The margin 25 is a diagnostic correction, not a production threshold; it is not proposed for production.
