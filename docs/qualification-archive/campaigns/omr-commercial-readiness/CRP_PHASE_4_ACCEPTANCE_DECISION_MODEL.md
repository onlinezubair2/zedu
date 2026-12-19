# ZEDU-OMR-CRP-01 — Phase 4 Acceptance Decision Model

**Status:** proposed formal model; no candidate evaluated.  
**No duration criterion is used.**

## 1. Outcomes

| Outcome | Definition |
|---|---|
| `PASS` | All applicable mandatory gates pass, required evidence is present, and existing acceptance thresholds are met on the authorized evidence. |
| `FAIL` | One or more applicable mandatory acceptance conditions are violated. |
| `NOT EVALUABLE` | Required evidence, ground truth, partition integrity or a metric is missing/invalid, so a decision cannot be made. |
| `BLOCKED` | A required owner/institutional approval, dependency, provenance requirement or mandatory prerequisite is unresolved. |
| `LIMITED ACCEPTANCE` | A narrowly defined capability is accepted with explicit scope, limitations and evidence; it is not full commercial readiness and cannot be generalized beyond that scope. |

## 2. Required gate aggregation
Evaluate every mandatory gate from `CRP_PHASE_4_SAFETY_AND_RELEASE_GATES.md`:

1. If any mandatory gate is `FAIL` → overall `FAIL`.
2. Else if any mandatory gate is `BLOCKED` → overall `BLOCKED`.
3. Else if any mandatory gate is `NOT EVALUABLE` → overall `NOT EVALUABLE`.
4. Else if all mandatory gates pass and all applicable acceptance thresholds pass → `PASS`.
5. `LIMITED ACCEPTANCE` only when a separately authorized scope explicitly lists the passing capability, excluded conditions, evidence and limitations; it cannot override a failed safety gate.

No “weighted average” can convert a failed gate into PASS.

## 3. Applicability
- A synthetic-only candidate cannot receive a `PASS` for physical/commercial readiness.
- A physical evaluation without independent truth or authorized provenance is `NOT EVALUABLE`/`BLOCKED`.
- A production claim without the production QR/ADM/registration path is `NOT EVALUABLE`.
- A holdout contaminated by tuning is invalid; the result is `NOT EVALUABLE` and the holdout is retired.
- Missing/invalid records are reported; they are not silently excluded to create a PASS.

## 4. Evidence required for PASS
- Frozen candidate manifest and hash.
- Authorized corpus manifest, partition register and ground truth.
- Holdout integrity and access record.
- Production-path evaluation evidence.
- Metric report with numerators/denominators, subgroups, worst case and base-clustered uncertainty.
- All mandatory gate evidence.

## 5. Decision authority
- `PASS`/`FAIL` for technical gates can be computed by the evaluator from the contract.
- Physical/legal/institutional gates require the designated authority.
- No automated score, synthetic result or historical campaign result can grant owner/institution approval.
- `LIMITED ACCEPTANCE` requires explicit owner authorization of scope.

## 6. Current state
No candidate, corpus or holdout exists. No Phase 4 acceptance decision can be made. Candidate development is not authorized by this model.
