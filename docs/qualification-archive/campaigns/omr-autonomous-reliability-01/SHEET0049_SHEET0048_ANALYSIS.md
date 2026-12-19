# SHEET-0049 and SHEET-0048 Analysis

## SHEET-0049
- Historical failures: **173 review**, 0 false-filled, 0 false-empty.
- Config: blank pattern, `stray` mark on option A, brightness+noise+quantize.
- Review fills: min 0.0903, median 0.0926, max 0.1043.
- All 173 are **bubble band-review routing**, not question-margin review.
- Probable cause: the stray mark is close to or touching the sampled inner region, raising fill just above `EMPTY_MAX=0.09` without reaching `MARKED_MIN=0.14`.
- A clean stray-free control was **not** run in this pass. This remains probable, not proven.

## SHEET-0048
- Historical failures: **10 review**, 0 false-filled, 0 false-empty.
- Config: sparse pattern, `erased` mark, blur+gamma+noise.
- Review fills: min 0.1032, median 0.1161, max 0.1336.
- All 10 are bubble band-review routing.
- Probable cause: faint residual ink after erasure enters the review band.
- The low count and lack of an isolated clean control make this unresolved.

## Handling decision
These 183 reviews are not automatically defects. The review routing is doing its safety job; the question is whether the examiner can make a reliable decision with the available crop and reason. No review outcome was removed to improve headline accuracy.
