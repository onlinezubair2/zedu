# Next Decision

## Established
**A. The erased-mark failures have a reproducible, well-supported cause.**
- All 146 false-empty are on the erased source.
- C4 localFill is 0.063–0.087, below 0.09.
- Contrast is 16–33, above the contrast gate.
- fillAt208 is high (median 0.916), so the image contains genuine mark signal.
- High ring-background variance inflates the local cut and suppresses the faint mark.

## Promising but not production-validated
**B. Separate experimental candidate E2 now shows promise.**
- Keeps frozen C4.
- Marks a C4-empty bubble when fixed fill >= 0.14 and contrast >= 5.
- Routes a C4-empty bubble to review when fixed fill >= 0.06 and contrast >= 15.
- Six-source generalization: **0 FF / 0 FE / 52 review (1.87%)**.
- Historical stress: **0 FF / 0 FE / 0 review**.

V4/V5/V6 remained unacceptable. E2 must be formalized and independently validated before any production decision.

## Remaining
**C. The production-safe solution remains unresolved.**
E2 is synthetic-only and has not been tested on physical captures. It must be evaluated on factory, locked holdout, new independent sources, and physical data separately. No production change is authorized.

## Next experiment
Formally freeze E2, verify it on a fresh source-separated set, then run physical-device validation. Do not tune E2 against any locked holdout.

Do not change C4 or production. Do not promote. Do not claim physical validation.
