# Night 04 Executive Summary

## What now works

- A review decision recalculates the result through the established scoring engine.
- The corrected result, grade, rank/percentile and durable history persist.
- Original recognition reads and scores are retained; reviewed answers are distinguishable.
- Original scan and question crop display in the review screen (synthetic evidence).
- Lock blocks single and bulk result mutations at the store level and after reload.
- Populated browser correction changed total by +5, added one history event, recomputed ranks correctly, and rejected a post-lock change.

## Repaired

- Review resolution previously only changed item state; it now recalculates.
- `/scan/review?resultId=` now loads and displays persisted result plus images.
- Store-level lock guards added.
- Student import `_knownClassIds` collision (carried from Night 03) remains repaired.

## Independently verified

- 22 correction fixtures including wrong/correct/blank/negative/partial/multiple changes.
- 6 lock/history DB assertions.
- Browser total delta and competition-rank recomputation.
- JSON/CSV agreement for 9 complete results.
- Mobile review with 2 evidence images, zero overflow.

## Remaining release-critical

- PDF field/page-break and desktop reopen.
- Crash/injected-failure recovery.
- Real camera evidence.
- Full browser correction matrix.
- Physical OMR.

## Recommended next milestone

Independent export/PDF verification plus injected-failure recovery; then physical capture evidence for the review path.

## Decision

`REVIEW-TO-RESULT LIFECYCLE QUALIFIED — OTHER RELEASE GAPS REMAIN`