# ZEDU-OMR-CRP-01 — Phase 2 Metric and Acceptance Contract

**Status:** proposed future contract; existing acceptance thresholds are unchanged.  
**Policy:** no duration, runtime, active-time, idle-time, recovery-time or wall-clock metric is defined, collected, compared or reported.

## 1. Units and denominators

- **Base sheet identity:** fixed source template/sheet identity. A seed, hash, crop, degradation or regeneration of that identity is a **derivative**, not a new base sheet.
- **Bubble event:** one option position on one fixture evaluated by one frozen candidate.
- **Question event:** one question on one fixture/candidate.
- **Sheet event:** one fixture/candidate.
- **Base-sheet result:** aggregate over its derivatives; report derivative count separately.

Every rate names its numerator and denominator. Bubble events are not treated as independent sheet samples. Confidence intervals, if reported, use base-sheet clustering or a documented base-identity bootstrap.

## 2. Per-bubble confusion and decisions

For every labeled bubble:

| Truth \ Decision | marked | empty | review |
|---|---:|---:|---:|
| filled | correct marked | **false-empty** | review |
| empty | **false-filled** | correct empty | review |

Definitions:
- **Correct automatic decision:** filled→marked or empty→empty.
- **False-filled:** truth empty, decision marked; automatic error.
- **False-empty:** truth filled, decision empty; automatic error.
- **Review/abstention:** decision review; neither automatic correct nor silent error.
- **Silent error:** any automatic incorrect decision (false-filled or false-empty) that would be accepted without review.
- **Automatic decision coverage:** `(correct automatic + silent errors) / all labeled bubbles`.
- **Silent-error rate:** `(false-filled + false-empty) / all labeled bubbles`.
- **Review rate:** `review / all labeled bubbles`.
- **Correct review referral:** review on a bubble/question whose measurement is ambiguous under the declared rule (for example, inside the band or within the margin), or review on a case that would otherwise be a silent error. Report the rule used; do not call every review “correct.”
- **Unnecessary review:** review on a clean/confident bubble measured outside the ambiguity rule.

Report numerator and denominator separately; never report only percentages.

## 3. Question and sheet metrics

- **Per-question exact answer:** the selected answer set equals the truth set, with no review on that question.
- **Per-question review:** at least one option review or question-level review.
- **Per-sheet exact answer:** all questions exact and no review on the sheet.
- **Per-sheet correct-with-review:** all answers exact when review corrections are applied; report separately from automatic exactness.
- **Sheet automatic failure:** any silent error on the sheet.
- **Multiple-mark performance:** exact expected set for single/multi; report missed mark, extra mark and split/merge.
- **Unattempted:** truth has no filled option and the decision is unattempted/empty consistent with the declared contract.

## 4. Required breakdowns

For every candidate and frozen input set:

1. Per-bubble accuracy.
2. False-filled count and rate.
3. False-empty count and rate.
4. Silent-error count and rate.
5. Review count and rate.
6. Automatic decision coverage.
7. Correct review referral and unnecessary review.
8. Multiple-mark detection.
9. Per-question exactness.
10. Per-sheet exactness and sheet failure.
11. Results by degradation category.
12. Results by base-sheet identity.
13. Results by severity/combination.
14. Worst base-sheet result.
15. Confusion matrix.
16. Confidence/uncertainty distribution, if the candidate provides it.
17. Derivative counts and event counts separately.

## 5. Existing implementation ambiguities

- The campaign’s `accuracy = correct / total` includes review in the denominator but does not count review as incorrect. This is not wrong, but it must be paired with review and silent-error rates.
- `falseFilled` and `falseEmpty` are bubble-level; `incorrect` includes both; review is separate.
- `sheetCorrect` requires no review and exact answers; a sheet with review is `sheetReview`, not automatically incorrect. This distinction must be retained.
- `selectionMode` is `single` in `sampleQuestionsFromImage`; synthetic “double” truth expects two filled options. The campaign measures bubble states, but production single-select routing may choose one or review. The truth semantics for double marks must be made explicit before using these sheets as generalization evidence.
- No current contract distinguishes “correct review” from “unnecessary review” or reports silent errors independently.
- The fixed `EMPTY_MAX=0.09`/`MARKED_MIN=0.14` bands and the candidate pixel threshold are different controls; reports must identify which control was changed.
- No metric may be computed from elapsed time or used to rank candidates.

## 6. Acceptance
Existing acceptance thresholds and gates are preserved. This contract does not lower a bar. A candidate is not acceptable merely because aggregate accuracy is high; false-filled, false-empty, silent errors, review burden and base-sheet worst case must satisfy the existing criteria.

## 7. Statistical treatment
- Report sample sizes in base sheets and derivatives, not only bubbles.
- If confidence intervals are used, resample base-sheet clusters, not individual bubbles.
- Do not claim a population guarantee from synthetic derivatives.
- Report uncertainty and unverified mechanisms explicitly.
