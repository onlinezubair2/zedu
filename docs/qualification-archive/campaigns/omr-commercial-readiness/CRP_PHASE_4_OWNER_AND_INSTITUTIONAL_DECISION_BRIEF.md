# ZEDU-OMR-CRP-01 — Phase 4 Owner and Institutional Decision Brief

**Status:** recommendations only; **no decision is approved**.  
**No duration metric is involved.**

## 1. Classification key
- `TECH-RESOLVED`: technical rule established by source/evidence.
- `TECH-DEFAULT`: recommended engineering default; no owner decision needed unless objected.
- `OWNER`: owner risk/scope decision.
- `ACADEMIC`: assessment/scoring semantics.
- `INSTITUTIONAL`: authorization/custody/privacy.
- `PRIVACY/LEGAL`: privacy or legal review.
- `EVIDENCE`: requires a pilot/experiment before a decision.
- `DEFERRED`: not required for the current gate.

## 2. Decision reconciliation

| ID | Decision | Classification | Recommendation / evidence | Consequence if unresolved |
|---|---|---|---|---|
| OD-01 | Physical `baseSheetId` definition | TECH-RESOLVED + INSTITUTIONAL | Original captured sheet with provenance; derivatives retain ID | Physical evidence cannot be partitioned |
| OD-02 | Authorized corpus sources | INSTITUTIONAL / PRIVACY | Synthetic for development; physical only with written authorization and consent | No physical corpus |
| OD-03 | Holdout custodian/access controller | INSTITUTIONAL | Independent custodian; implementation team no label access | Holdout cannot be sealed/evaluated |
| OD-04 | Two labellers + adjudicator | INSTITUTIONAL | Named independent roles, not system operators | Ground truth not independent |
| OD-05 | Double-mark/crossed-out scoring | ACADEMIC + OWNER | Separate physical state, intended response, system response, scoring policy; review where policy unresolved | Multiple-mark metrics not interpretable |
| OD-06 | Single vs multi selection truth | ACADEMIC + TECH-DEFAULT | Declare `selectionMode` per template; no implicit single-select truth | Bubble and question metrics conflict |
| OD-07 | Degradation severity ranges | EVIDENCE + TECH-DEFAULT | Calibrate in pilot; no invented ranges; record parameters | Matrix not reproducible |
| OD-08 | Minimum independent base sheets | EVIDENCE + OWNER | Base-clustered precision method; approve final minimum after pilot | No defensible sufficiency claim |
| OD-09 | Physical device/printer/paper scope | OWNER + INSTITUTIONAL | Define only within authorized physical protocol | Physical claims limited/blocked |
| OD-10 | Authoritative production path/version | TECH-RESOLVED | `decodeSheet`→QR M00→`readAdmSheet` is the production path; version in manifest | Results may not represent production |
| OD-11 | Review-rate acceptance | OWNER | Preserve existing 1–2% clean / 5–10% degraded; clarify denominator and gate status | Candidate selection ambiguous |
| OD-12 | Silent-error acceptance | OWNER | Preserve existing ≤0.5% of auto-accepted marks; use Phase 4 silent-error definition | Release decision unsafe |
| OD-13 | Holdout compromise/replacement | TECH-RESOLVED + INSTITUTIONAL | Retire compromised holdout; new independent holdout required | Contaminated evidence |
| OD-14 | Privacy/storage/retention | PRIVACY/LEGAL + INSTITUTIONAL | Institutional review, access log, retention/deletion policy | Physical corpus prohibited |
| OD-15 | Mandatory degradation combinations | TECH-DEFAULT + OWNER | C01–C08 mandatory where feasible; mark gaps explicitly | Coverage claims incomplete |
| OD-16 | Production observation use | TECH-RESOLVED | Separate from tuning; never a substitute for controlled evidence | Evidence contamination |
| OD-17 | Template/QR/ADM version governance | TECH-RESOLVED + OWNER | Version every template/map/QR in manifest; owner sets supported set | Results not comparable |
| OD-18 | Pilot corpus authorization | OWNER + INSTITUTIONAL | Authorize only after Phase 4; no collection in Phase 3/4 | Sufficiency method untested |

## 3. Genuine owner/institutional asks
1. Authorize physical corpus scope, source, consent, storage/retention and privacy review.
2. Appoint holdout custodian and access controller.
3. Appoint two independent labellers and adjudicator.
4. Approve double-mark/crossed-out assessment semantics.
5. Confirm review-rate and silent-error risk tolerance using existing values.
6. Confirm supported production template/QR/ADM versions.
7. Approve the final minimum independent base-sheet count after a pilot.
8. Authorize any pilot/physical collection and any subsequent candidate development.

## 4. Not owner decisions
Metric formulas, base-sheet lineage enforcement, partition leakage rejection, manifest/hash validation, uncertainty clustering, evidence-class separation, reporting structure and failure-taxonomy mapping are technical defaults resolved in Phase 4 documents.

## 5. Current gate
No owner/institutional decision is marked approved. The contract can be reviewed, but physical validation, holdout evaluation and commercial readiness remain blocked until the relevant decisions are formally recorded.
