# ZEDU-OMR-CRP-01 — Phase 5 Entry Gate Assessment

**Status:** `OWNER APPROVAL REQUIRED BEFORE CANDIDATE DEVELOPMENT`  
**No candidate implemented, no corpus/holdout created, no campaign started, no production change.**  
**No duration metric is used.**

## 1. Conclusion
Isolated synthetic candidate development is **technically separable** from physical, holdout, institutional and production work. It is **not authorized** by the existing programme record: Phase 4 status says Phase 5 requires owner authorization and acceptance-contract approval, and no approval is documented. The correct entry gate is therefore owner approval, not implementation.

## 2. What is already satisfied
- Phase 2 failure mechanisms and candidate development direction are documented.
- Phase 3 base-sheet/partition/holdout architecture is documented.
- Phase 4 metric, threshold, safety, traceability and decision models are documented.
- Candidate workspace and synthetic-only boundaries can be specified.
- Production source, campaign state and historical evidence are intact.

## 3. What is not satisfied
- No documented owner authorization for Phase 5.
- No documented owner approval of the Phase 4 acceptance contract.
- No authorization for new disposable synthetic fixtures beyond existing evidence.
- Double-mark/crossed-out semantics remain academic/owner decisions; those cases should be excluded unless approved.
- Production template/QR/ADM version policy remains open.
- Physical corpus, holdout custodian, labellers/adjudicator and privacy approvals remain absent.

## 4. Exact approval needed
Owner should explicitly authorize:
1. Isolated synthetic candidate development only.
2. Use of existing synthetic diagnostic fixtures/results; optional new disposable synthetic fixtures.
3. The Phase 4 metric/acceptance contract for candidate comparison, or required changes.
4. Candidate workspace at `D:\REA cloned apps\spikes\omr-candidate-workspace\` or an approved alternative.
5. Exclusion of double-mark/crossed-out cases until OD-05/06 are approved.
6. No production source/threshold/geometry/dependency change; no holdout, physical data, campaign or commit/push.

Institutional approvals are not required for this synthetic-only scope. They remain required for physical corpus, physical validation, pilot, holdout with institutional data and commercial release.

## 5. Activities not approved by this gate
- Candidate implementation or execution.
- Creating a corpus/manifest or new fixtures.
- Creating/evaluating a holdout.
- Physical data or device validation.
- Campaign/runner execution.
- Production deployment or commercial-readiness claim.

## 6. Recommended owner decision
Approve a bounded synthetic-only Phase 5 with the Phase 4 contract, candidate workspace, explicit candidate config, no holdout/physical use, and no production changes. This is the earliest technically defensible point; it does not approve physical or commercial readiness.

## 7. Gate result
`OWNER APPROVAL REQUIRED BEFORE CANDIDATE DEVELOPMENT`.
