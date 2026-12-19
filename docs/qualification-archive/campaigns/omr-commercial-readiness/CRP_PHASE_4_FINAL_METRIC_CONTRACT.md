# ZEDU-OMR-CRP-01 — Phase 4 Final Metric Contract

**Status:** authoritative proposed contract; existing acceptance thresholds preserved.  
**No duration metric is defined, collected, reported or used.**  
**Evidence:** Phase 2/3 reports; production source inspection.

## 1. Units and populations
- **Base sheet:** immutable `baseSheetId`; independent unit.
- **Derivative:** seed/hash/transformation/batch/repeat of a base; not independent.
- **Bubble event:** one option/bubble evaluation on one fixture by one frozen candidate.
- **Question event:** one question on one fixture/candidate.
- **Sheet event:** one fixture/candidate.
- **Eligible population:** independently labelled records with resolved ground truth and valid provenance. Exclusions are reported with reason; they are not silently removed.

## 2. Outcome model
Every evaluated item has one outcome:

| Level | Correct | Incorrect | Review | Invalid/missing |
|---|---|---|---|---|
| Bubble | expected empty→empty; expected marked→marked | false-filled or false-empty | review | unreadable/no truth |
| Question | selected answer set matches approved truth | wrong set, silent omission/extra | routed review | processing/truth unavailable |
| Sheet | all eligible questions correct under approved interpretation | any silent error | review-required | processing/truth unavailable |

Multiple-mark handling has separate layers: physical mark state, intended response, system-recognized response, assessment/scoring interpretation. Recognition metrics never decide academic scoring semantics.

## 3. Bubble confusion matrix
For labelled bubbles with resolved truth:

| Truth \ Decision | marked | empty | review |
|---|---:|---:|---:|
| marked | correct marked | false-empty | review |
| empty | false-filled | correct empty | review |

Review is never counted as a correct automatic decision. Unreadable/invalid/no-truth records are reported separately and are not silently mapped to empty or marked.

## 4. Metric formulas

Let:
- `B` = all eligible labelled bubbles;
- `B_auto` = eligible bubbles with automatic marked/empty decision;
- `B_marked_truth`, `B_empty_truth` = labelled marked/empty bubbles;
- `B_review` = eligible bubbles routed to review;
- `B_correct_auto` = auto decisions matching truth;
- `B_false_filled` = empty truth, marked decision;
- `B_false_empty` = marked truth, empty decision.

1. **Per-bubble automatic accuracy** = `B_correct_auto / B_auto`.
2. **Per-bubble all-label accuracy** = `(B_correct_auto) / B`; review is not correct. Report both and label clearly.
3. **False-filled rate** = `B_false_filled / B_empty_truth`.
4. **False-empty rate** = `B_false_empty / B_marked_truth`.
5. **Bubble review rate** = `B_review / B`.
6. **Bubble silent-error rate** = `(B_false_filled + B_false_empty) / B_auto`.
7. **Silent-error share of all labelled** = `(B_false_filled + B_false_empty) / B` (diagnostic).

Numerators and denominators are always reported; no percentage-only reporting.

## 5. Question-level metrics
Let `Q` = eligible labelled questions; `Q_auto` = questions with no review and an automatic selected answer; `Q_review` = questions with review; `Q_correct_auto` = auto questions matching approved answer truth; `Q_silent_error` = auto questions with wrong/omitted/extra/multiple-mark error.

- **Question automatic accuracy** = `Q_correct_auto / Q_auto`.
- **Question all-label accuracy** = `Q_correct_auto / Q`.
- **Question review rate** = `Q_review / Q`.
- **Question silent-error rate** = `Q_silent_error / Q_auto`.
- **Silent acceptance count** = `Q_silent_error`.
- A question is auto-accepted only when it has no review and a valid selected answer. A question with a review is not a silent acceptance.
- An unreadable/processing failure is not an empty answer; it is reported separately.

## 6. Review routing
- **Required-review set** = independently labelled ambiguous/invalid/unreadable/conflicting cases plus cases whose measured state is inside the declared ambiguity rule.
- **Correct review-routing rate** = required-review cases routed to review / required-review cases.
- **Unnecessary review rate** = unambiguous, confidently measurable cases routed to review / eligible unambiguous cases.
- **Missed-review rate** = required-review cases automatically accepted / required-review cases; this is a safety failure.
- Review rate alone is not a safety proof; excessive review is reported and assessed under existing criteria.

## 7. Sheet metrics
- **Per-sheet automatic exact** = sheets where every eligible question is auto-correct under approved truth.
- **Per-sheet exact-after-review** = sheets where all answers are correct after approved review corrections; report separately.
- **Per-sheet silent failure** = any silent question error on the sheet.
- **Per-sheet review** = any review-required question.
- A sheet with a review is not counted as automatically exact; it is not silently treated as correct or incorrect.

## 8. Multiple-mark metrics
Report separately:
- genuine multiple mark detected/flagged;
- single mark incorrectly treated as multiple;
- empty incorrectly treated as multiple;
- crossed-out/erased/residual behavior;
- question-level selected set exact/missed/extra/split/merge.

Academic scoring of multiple marks is an owner/academic decision and is not defined here.

## 9. Aggregation
- **Micro:** pooled events; diagnostic only, not primary for independence.
- **Macro:** mean over base sheets; report base-sheet count.
- **Base-clustered:** resample bases, not bubbles; primary uncertainty.
- **Subgroup:** by template, degradation, combination, mark type, acquisition.
- **Worst-case:** minimum/poorest base-sheet or mandatory subgroup result.

Primary: base-sheet-level and worst-case results. Micro totals are diagnostic and must not conceal weak subgroups. Synthetic and physical evidence are never pooled. Development and validation are never pooled into holdout.

## 10. Uncertainty
- Use base-sheet-clustered intervals (bootstrap or documented equivalent).
- Do not compute confidence from thousands of bubbles on few sheets as if independent.
- If sample size is inadequate, report `DESCRIPTIVE ONLY` or `NOT EVALUABLE`; do not imply generalization.
- Report excluded/invalid/missing counts and reasons.

## 11. Required reporting
Every candidate reports development, validation and frozen holdout separately; synthetic, physical and production observations separately; per-base and worst-case; confusion matrices; false-filled/false-empty/silent/review; multiple-mark; subgroup; uncertainty; derivative and base counts.

## 12. Non-duration
No runtime, active/idle/interruption/recovery duration, execution target or time-based ranking is a metric, gate or tie-breaker.

## 13. Acceptance
Existing acceptance thresholds are preserved; see the threshold register. This contract defines calculation, not new limits. A candidate with a high aggregate score but a failed silent-error or safety gate fails.
