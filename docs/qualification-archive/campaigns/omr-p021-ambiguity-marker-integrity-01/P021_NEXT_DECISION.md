# P0.21 Next Decision

## Decision

`1. AMBIGUITY SAFETY AND MARKER INTEGRITY PASS — SYNTHETIC HOLDOUT`

## Evidence

Ambiguity safety:

- 111/111 ambiguous gray cases routed to review.
- 0 auto-marked; 0 auto-empty.
- Clear answer preservation: 4,230/4,230 marked and 13,878/13,878 empty.
- 0 clear reviews, 0 false-filled, 0 false-empty.

Marker integrity:

- 93/93 valid marker sets accepted correctly.
- 3/3 missing marker sets rejected.
- 0 incorrect marker-set acceptances.
- 0 false accepted marker candidates after arbitration.
- 0 duplicate physical markers counted twice.
- Raw detector behaviour remains visible: 12 spurious and 3 duplicate candidates across 96 sheets.

End to end:

- 48/48 expected-clean sheets review-clean.
- 96/96 QR exact.
- 93/93 decodable identities exact.
- 0 identity reviews.

## Readiness

The experimental ADM-X50-v3 safety layers passed the synthetic locked holdout. This supports a further isolated implementation evaluation of the same geometry with the independent guard and marker arbitration.

It does not authorize production integration, E2 promotion, template replacement, or physical-validation claims. ADM-X50-v3 remains experimental; no physical test has occurred.

## Follow-up

1. Run a new, physical print/camera trial without changing E2 or the adapter.
2. Stress the photometric guard near its 16/227 boundaries under real lighting and paper variation.
3. Add detector-level debouncing or improved detector configuration only as a separately authorized investigation.
4. Keep raw and arbitrated marker metrics separate in every subsequent report.
