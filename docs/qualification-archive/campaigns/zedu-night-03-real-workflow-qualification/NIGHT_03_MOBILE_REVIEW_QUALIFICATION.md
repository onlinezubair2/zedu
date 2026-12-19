# Night 03 Populated Mobile Review Qualification

## Test

Seeded one pending-review result and opened `/scan/review?resultId=mobile-review` at:

- 360x640
- 375x667
- 390x844

Evidence: `test-results/mobile-review.json`, screenshots `evidence/mobile-review-*.png`.

## Results

| Viewport | Horizontal overflow | Review item rendered | Accept/Reject controls | Result |
|---|---:|---|---|---|
| 360x640 | 0 px | Yes | Yes | PASS |
| 375x667 | 0 px | Yes | Yes | PASS |
| 390x844 | 0 px | Yes | Yes | PASS |

## Not tested

- Original scan image and crop visibility (the review view has no image rendering).
- Mark-empty and reject decision persistence.
- Save/cancel, dialogs, keyboard focus order and touch-target sizing.
- Long student names and long reason text.
- Navigation away/back with unsaved decision.

## Classification

Mobile populated **layout and basic review visibility**: PASS. Full mobile review workflow: **PARTIAL**.