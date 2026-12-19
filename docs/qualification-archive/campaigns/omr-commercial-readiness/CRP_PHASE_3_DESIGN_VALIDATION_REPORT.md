# ZEDU-OMR-CRP-01 — Phase 3 Design Validation Report

**Status:** design validated for owner review; no corpus, holdout, candidate or campaign created.  
**No duration metric appears in Phase 3 design.**

## 1. Documents reviewed
- `CRP_PHASE_3_EXPERIMENTAL_CORPUS_ARCHITECTURE.md`
- `CRP_PHASE_3_DEGRADATION_AND_COVERAGE_MATRIX.md`
- `CRP_PHASE_3_PRODUCTION_REPRESENTATIVE_EVALUATION_DESIGN.md`
- `CRP_PHASE_3_GROUND_TRUTH_AND_PROVENANCE_PROTOCOL.md`
- `CRP_PHASE_3_CORPUS_MANIFEST_SCHEMA.md`
- `CRP_PHASE_3_HOLDOUT_GOVERNANCE.md`
- `CRP_PHASE_3_CORPUS_SUFFICIENCY_AND_METRIC_PROTOCOL.md`
- `CRP_PHASE_3_OPEN_DECISIONS_REGISTER.md`
- Phase 2 reports and programme status

## 2. Internal consistency checks

| Check | Result | Note |
|---|---|---|
| Independent evidence unit unambiguous | PASS | `baseSheetId`; hash/seed/batch/bubble are derivatives |
| Base-sheet lineage enforceable | PASS | parent/base/partition fields and graph checks |
| Development/validation/holdout disjoint | PASS | enforced by `baseSheetId`, not hash alone |
| Combined degradation represented | PASS | C01–C08; severity ranges explicitly unresolved |
| Production-representative path specified | PASS | QR→ADM→registration→sampling→classification→selection→review→scoring |
| Geometry validation independent of renderer/sampler | PASS | independent oracle required; shared layout alone prohibited |
| Ground truth independent of system | PASS | two labellers + adjudicator; system cannot self-label |
| Double-mark semantics governed | PASS WITH OPEN DECISION | four-layer model; scoring rule requires owner/academic approval |
| Evidence classes unambiguous | PASS | synthetic diagnostic/validation, physical validation, production observation |
| Manifest schema implementable | PASS | fields, required/optional, hashes, lineage, partition validation |
| Holdout governance complete | PASS | custodian, sealing, access, compromise, replacement |
| Sufficiency methodology defensible | PASS WITH OPEN NUMBERS | method defined; exact counts unresolved |
| Existing acceptance thresholds preserved | PASS | no threshold change; no lower bar |
| No duration metrics | PASS | no duration fields or rankings |
| No unauthorized collection/implementation | PASS | no corpus, no holdout, no production change |
| No synthetic/physical confusion | PASS | evidence classes separate; promotion prohibited |
| No production/campaign confusion | PASS | paths explicitly separated |

## 3. Residual risks
- Exact severity ranges and minimum base-sheet counts remain unresolved.
- Holdout custodian, labellers and physical authorization are not assigned.
- Double-mark/crossed-out scoring policy requires academic/owner approval.
- Production path/template/QR/ADM version governance needs confirmation.
- Physical evidence and privacy controls are unavailable in this phase.
- The historical synthetic corpus remains diagnostic only.

## 4. Preservation checks
- No corpus or manifest instance created.
- No holdout created or evaluated.
- No campaign or recognition process started.
- No production source, threshold, geometry or dependency changed.
- No historical batch/report/forensics file modified.
- No `Worked exam files/` access.
- No physical evidence fabricated or reclassified.
- No commit, push, deploy, tag or release.

## 5. Gate result
**COMPLETE — DESIGN BASELINE ESTABLISHED; OWNER DECISIONS OPEN.**

The design is suitable for owner review. It does not claim corpus existence, holdout establishment, recognition reliability, physical validation or commercial readiness.
