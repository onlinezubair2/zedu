# ADM-X50-v3 Physical Validation Plan

## Preconditions

- Freeze ADM-X50-v3 SVG/reference hashes and P0.21 guard/arbitration versions.
- Print at 100% scale on at least two printers and two paper weights.
- Register each printed sheet with a unique source id; keep digital source hashes.

## Test matrix

1. Page fit: measure marker centres and page scale; reject scale error beyond declared tolerance.
2. Marker detection: four markers present, missing-marker negative, duplicate/spurious shapes.
3. Perspective: 0, ±2, ±5 degrees; camera height variation.
4. Lighting: bright, dim, uneven side-light, warm/cool white balance.
5. Camera: two resolutions; autofocus on/off; JPEG and PNG.
6. Answers: clear empty, clear marked, gray intensities, multiple marks, single marks.
7. Identity: leading zeros, blank identity, all digits.
8. Ambiguity: verify guard reviews every ambiguous gray, never auto-accepts.
9. Human review: verify correction, audit trail and recalculation.
10. End-to-end result: scan, identify, score, rank, export and compare to an independently calculated record.

## Acceptance gates

- No false-filled or false-empty on clear unambiguous answers.
- Zero ambiguous gray auto-accepted as marked/empty.
- Required marker set accepted on valid sheets; missing/conflicting rejected.
- Identity exact on valid unambiguous sheets.
- No data loss and backup/restore round-trip after the trial.

## Outputs

Physical evidence bundle with original images, raw detector output, measurements, review decisions, result records and hashes. No production promotion is authorized by the trial itself.
