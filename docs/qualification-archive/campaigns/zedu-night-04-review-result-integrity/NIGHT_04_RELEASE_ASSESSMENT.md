# Night 04 Release Assessment

## Decision

`REVIEW-TO-RESULT LIFECYCLE QUALIFIED — OTHER RELEASE GAPS REMAIN`

## Qualified chain

Persisted result → review decision → durable `reviewHistory` → recalculated question scores/total/percentage/grade → recomputed rank/percentile → same-record persistence → lock → post-lock rejection → reload retention → export.

Evidence:
- 22 independent review-recalculation assertions.
- Browser correction: total **+5**, history **1**, rank check **true**.
- Original sheet and crop displayed: **2 images**.
- Locked=true; post-lock review item remained `open`.
- JSON/CSV agree for all 9 complete exported results; leading zeros/Unicode preserved.
- 100 suites, check/lint/build/verify pass.

## Other release gaps

- PDF textual/page-break and desktop reopen.
- Injected persistence failure/crash recovery.
- Real camera scan evidence (synthetic only).
- Browser matrix for negative marking, partial credit and multiple corrections.
- Result-detail/analytics/PDF full cross-consumer comparison after correction.
- Physical OMR remains deferred.
- Night 03 manifest discrepancy due evidence overwrite is recorded.

## Classification rationale

The complete review→result→lock→reload path passed in a populated browser run with independent scoring checks and durable history/image evidence. Remaining gaps are outside that lifecycle or lack physical/desktop evidence.