# Night 04 Review Recalculation

## Implementation

`src/services/review-correction.js` applies a review decision to one question, rebuilds the result’s reads, invokes the established `scoreResult` engine, and updates question outcomes, marks, total, percentage and grade.

`App.saveReviewedResult` replaces the corrected result in the exam set, recomputes rank/percentile across all results, and persists all results in one `results` store transaction.

## Behaviours tested

`tests/p0-night04-review-correction-selftest.js` — 22 assertions PASS:

- wrong → correct (0 → 5 marks; total 10 → 15)
- correct → wrong (15 → 10)
- unanswered → marked
- marked → empty
- negative marking (wrong deduction applied)
- partial credit (multi key A;C, selected A = 2.5/5)
- invalid correction rejected without mutation
- multiple corrections append history without erasing prior events
- original reads and original question scores retained
- reviewed question marked `reviewed`, `previousAnswer`, `reviewedAnswer`
- review item resolved and history event contains scoring impact

## Browser evidence

Populated workflow (`test-results/populated-workflow.json`):

- Review correction total delta: **+5**
- Review history events: **1**
- Rank check after recomputation: **true**
- Images displayed: 2 (original sheet + crop)
- Locked status: true
- Post-lock correction state remained `open`

## Not qualified

- Browser-level negative-marking and partial-credit corrections.
- Multi-correction browser flow.
- Result-detail/PDF consumer comparison after a correction (CSV/JSON consistency was checked).
- Independent expected score file was not emitted by the browser runner; unit fixtures carry independent expected values.

## Classification

Recalculation core and one populated browser correction: **PASS**. Broad correction matrix in browser: **PARTIAL**.