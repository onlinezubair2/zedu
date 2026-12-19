# ZEDU-OMR-CRP-01 — Phase 3 Holdout Governance

**Status:** proposed governance; no holdout created or evaluated.  
**No duration metric is involved.**

## 1. Custodian
- The frozen global holdout is controlled by an independent custodian designated by the owner/institution, not by the implementation team.
- The custodian controls base-sheet selection, labels, manifest sealing and access.
- The implementation team may receive only the approved evaluation interface and aggregate/row-level results authorized by the custodian.

## 2. Access restrictions
- No candidate developer may inspect holdout labels, base identities, source images or per-record outcomes during development.
- Access requires a written evaluation request with candidate hash, config, metric contract and partition register.
- Every access and evaluation is logged with actor, purpose, candidate hash and result hash.
- Raw holdout data is not copied into development or campaign directories.

## 3. Creation and sealing
- Holdout base identities are disjoint from development and validation.
- All derivatives of a holdout base remain in holdout.
- The holdout manifest is hashed and sealed before any candidate development.
- The custodian records source provenance, ground-truth version, adjudication and evidence class.
- No holdout result is generated until the candidate is frozen.

## 4. Candidate freeze and evaluation
1. Candidate is selected using development/validation only.
2. Candidate source and configuration are frozen and hashed.
3. Holdout manifest and partition register are verified.
4. Custodian authorizes one evaluation.
5. Evaluation uses the approved production-representative procedure.
6. Results and failure records are preserved.
7. No tuning is performed on holdout outcomes.

## 5. Compromise and retirement
A holdout is compromised if labels, identities or results were exposed to tuning, if partition isolation failed, if the manifest was altered, or if the evaluation procedure deviated from the approved protocol.

A compromised holdout:
- is retired for that candidate and any subsequent version;
- is retained in audit history with the compromise reason;
- is replaced by a new independently sourced holdout if evaluation is to continue.

## 6. Candidate changes after holdout
If holdout results are inspected and the candidate is changed, the existing holdout is no longer an untouched final evaluation for the changed candidate. A new independent holdout is required.

## 7. Audit
Maintain:
- holdout creation authorization;
- custodian identity and role;
- manifest/partition/ground-truth hashes;
- access log;
- evaluation request and authorization;
- frozen candidate manifest;
- raw results and failure register;
- compromise/retirement records.

## 8. Current status
No holdout exists. No holdout was created, accessed or evaluated in Phase 3. Holdout custodian and authorization remain owner/institutional decisions.
