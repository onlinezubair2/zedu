# ZEDU-OMR-CRP-01 — Phase 4 Safety and Release Gates

**Status:** proposed non-compensatory gate set; values unchanged, no approval fabricated.  
**No duration gate or metric exists.**

## 1. Gate principle
A strong aggregate score cannot compensate for a failed safety gate. Every mandatory gate is evaluated independently; any `FAIL`, `NOT EVALUABLE` or `BLOCKED` mandatory gate prevents overall `PASS`.

## 2. Mandatory gates

| Gate | Condition for PASS | Evidence | Failure consequence | Approval |
|---|---|---|---|---|
| G-01 Silent errors | Existing real-sheet silent-error limit satisfied; synthetic silent-error gate satisfied where applicable | frozen holdout/physical corpus | FAIL / release blocked | Owner/institution for physical |
| G-02 False-filled | No unreviewed false-filled accepted outside the approved limit; reported separately | holdout by condition/base | FAIL if safety limit exceeded | Owner |
| G-03 False-empty | No unreviewed false-empty accepted outside the approved limit | holdout by condition/base | FAIL if safety limit exceeded | Owner |
| G-04 Review routing | Required-review cases routed; review burden within approved criteria | review audit | FAIL/BLOCKED | Owner |
| G-05 Multiple-mark safety | Multiple marks not silently converted to wrong answers; approved policy applied | labelled multiple cases | FAIL if silent misinterpretation | Academic + owner |
| G-06 Ground truth | Complete, independent, adjudicated; no unresolved disagreement in evaluated records | manifest/truth audit | NOT EVALUABLE/BLOCKED | Institution |
| G-07 Base-sheet integrity | No base-sheet partition leakage; derivatives counted correctly | partition validation | INVALID / NOT EVALUABLE | Technical |
| G-08 Holdout integrity | Holdout sealed, uncompromised, authorized | holdout audit | BLOCKED | Custodian/owner |
| G-09 Provenance | Source, transformation and authorization provenance present | manifest | NOT EVALUABLE/BLOCKED for physical | Institution/privacy |
| G-10 Physical evidence | Genuine physical evidence where physical performance is claimed | physical corpus | BLOCKED for physical claim | Owner/institution |
| G-11 Production path | Evaluation uses production QR/ADM/registration path | pipeline audit | NOT EVALUABLE for production claim | Technical + owner |
| G-12 Template/QR/ADM compatibility | Template/map/version compatibility verified | manifest + tests | BLOCKED/FAIL | Technical |
| G-13 Processing/import failures | Failures handled explicitly; not silently empty | failure register | FAIL if silent | Technical |
| G-14 Data/result integrity | Result, review, scoring and export integrity verified | end-to-end tests | FAIL/BLOCKED | Technical |
| G-15 Evidence-class separation | Synthetic, physical and production results not pooled or promoted | evidence audit | INVALID | Technical |
| G-16 No unauthorized change | No unapproved production threshold/algorithm/geometry change | diff/provenance | BLOCKED | Owner |

## 3. Gate statuses
- **PASS:** all applicable conditions satisfied.
- **FAIL:** a condition is violated.
- **NOT EVALUABLE:** required evidence/metric is missing or invalid.
- **BLOCKED:** a required approval, dependency, provenance or prerequisite is unresolved.
- **LIMITED ACCEPTANCE:** only a narrow, explicitly scoped capability passes; not full readiness.

## 4. Defaults requiring approval
- G-01/G-02/G-03 tolerances rely on existing acceptance values; do not invent new limits.
- G-04 review burden thresholds depend on owner risk tolerance.
- G-05 scoring semantics require academic/owner approval.
- G-06/G-09/G-10 require institutional/privacy authorization.
- G-08 custodian must be appointed.

## 5. Non-compensation rule
Overall `PASS` is impossible if any mandatory gate is `FAIL`, `NOT EVALUABLE` or `BLOCKED`. Aggregate accuracy, favorable subgroups or synthetic success cannot override a failed mandatory gate.
