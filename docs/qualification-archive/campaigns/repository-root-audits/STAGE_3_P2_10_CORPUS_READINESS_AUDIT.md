# Stage 3 P2.10 Corpus Readiness Audit

**Audit date:** 2026-12-15
**Repository:** `D:\REA cloned apps\evalBee v2`
**Branch / baseline:** `main` at `d7a5ebff1bd004b2481164375dcff4b3953c75d9`
**Mode:** Read-only audit. No application code, thresholds, Firebase configuration, dependencies, corpus files, or committed artefacts were changed.
**Controlling procedure:** `tests/corpus/P2.10_PROCEDURE.md`
**Decision register:** `tests/corpus/P2.10_OWNER_DECISIONS.md`
**Release checklist:** `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md`

## 1. Verdict

**P2.10 readiness: NOT READY / UNVERIFIED.**

| Area | Status | Basis |
|---|---|---|
| Corrected P2.10 procedure | Present | `P2.10_PROCEDURE.md` defines the 60-photo corpus, 25-question EVB-S25 truth contract, external storage rule, double labelling, adjudication, and acceptance chain. |
| Technical corpus gate | Implemented and fail-closed | `tests/corpus/corpus-manifest.mjs` and `tests/corpus/corpus-gate.mjs`; two safe fail-closed checks passed as expected. |
| External physical corpus | Absent | `ZEDU_CORPUS_DIR` is unset; no external corpus path was supplied. |
| Manifest | Absent | `tests/corpus/manifest.csv` does not exist; no external `manifest.csv` was supplied. |
| Physical images | 0 of 60 | Core 0/40; degraded photocopy 0/10; degraded tilted 0/10. |
| Physical labels and adjudication | 0 | No independent physical-sheet labels, no adjudicator record, no adjudicated truth for P2.10. |
| Institutional governance | Blocked | 13 of 13 owner decisions are `OPEN`; institutional sign-off is `PENDING INSTITUTIONAL APPROVAL`; release checklist is `COLLECTION RELEASE: BLOCKED`. |
| Human provenance review | Absent | No independent provenance review tied to a physical manifest SHA-256 and image inventory. |
| Recognition measurement | Not run | The gate failed closed before measurement because no valid corpus was configured. |
| P2.10 result | `UNVERIFIED` | No PASS, FAIL, or calibration result is justified. |

P2.10 is **technically prepared but institutionally and physically unready**. The existing synthetic corpus and digital worked-exam files are not physical-validation evidence and must not be counted toward the 60-photo requirement.

## 2. What P2.10 requires

The corrected procedure requires:

- **60 physical photographs**: 40 core, 10 degraded photocopies, and 10 tilted handheld captures.
- Core composition: five anonymised students x two phones x two lighting conditions x two instruments (40 combinations), with at least two printers and two paper stocks.
- One copier identity across all ten degraded photocopies.
- Two independent labellers for every image; a third-person adjudicator for every disagreement; 25 A-D or `-` answers per truth field.
- An external `manifest.csv` with 19 columns, including `evidenceClass: physical_validation`, SHA-256, category, capture metadata, labeller identities, and adjudicated truth.
- External storage outside the repository, with fail-closed real-path containment.
- Gate thresholds: per-mark accuracy at least **98%**; silent-error rate at most **0.5%**; review-route rate reported.
- Human provenance review and genuine institutional authorization before `PHYSICAL_VALIDATION_ACCEPTED`.

A smaller sample, an internal repository path, a synthetic corpus, a digital PDF, or a manifest label alone cannot produce PASS.

## 3. Readiness matrix

| Requirement | Required | Observed | Status |
|---|---:|---:|---|
| Core photographs | 40 | 0 | `ABSENT` |
| Degraded photocopies | 10 | 0 | `ABSENT` |
| Degraded tilted captures | 10 | 0 | `ABSENT` |
| Total physical photographs | 60 | 0 | `ABSENT` |
| Anonymised core students | 5 | 0 | `ABSENT` |
| Phones | 2 | 0 | `ABSENT` |
| Lighting conditions | 2 | 0 | `ABSENT` |
| Instruments | 2 | 0 | `ABSENT` |
| Printers | 2 | 0 | `ABSENT` |
| Paper stocks | 2 | 0 | `ABSENT` |
| Independent labellers | 2 | 0 | `ABSENT` |
| Third-person adjudications | As needed | 0 | `ABSENT` |
| Physical manifest | 1 external `manifest.csv` | 0 | `ABSENT` |
| Physical image checksums | 60 | 0 | `ABSENT` |
| External corpus directory | Configured outside repo | Unset | `ABSENT` |
| Owner decisions approved | 13 | 0 approved; 13 open | `BLOCKED` |
| Institutional sign-off | Signed release | Pending | `BLOCKED` |
| Provenance review | Accepted review tied to exact hashes | 0 | `ABSENT` |
| Institutional authorization | Verified signed envelope | 0 | `ABSENT` |

## 4. Verified gate and tooling behaviour

### 4.1 Safe checks executed

Command:

```powershell
npm run corpus-gate
```

Result: exit `1`, `[CORPUS_DIR_REQUIRED]`; the gate reported `UNVERIFIED - corpus contract failed before measurement`. No recognition measurement ran.

Command:

```powershell
npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only
```

Result: exit `1`, `[CORPUS_DIR_INSIDE_REPO]`; the gate refused the in-repository synthetic corpus before measurement. No recognition measurement ran.

### 4.2 Code-inspected controls

The following controls are present in the implementation:

- Exact category totals: `CORE_TOTAL = 40`, `DEGRADED_PHOTOCOPY_TOTAL = 10`, `DEGRADED_TILTED_TOTAL = 10` (`tests/corpus/corpus-manifest.mjs:14-17`).
- EVB-S25 truth contract: 25 questions and A-D/`-` tokens (`tests/corpus/corpus-manifest.mjs:28`).
- Required 19-column manifest schema (`tests/corpus/corpus-manifest.mjs:60`).
- Fail-closed evidence classification: the production gate rejects missing, invalid, mixed, or `synthetic_test` classes.
- Rejection of known synthetic fingerprints, synthetic image markers, synthetic governance records, and images below 256 x 256.
- Distinct labeller enforcement and third-person adjudication (`tests/corpus/corpus-manifest.mjs:606-616`).
- Exact count enforcement (`tests/corpus/corpus-manifest.mjs:640-646`).
- Accuracy and silent-error thresholds (`tests/corpus/corpus-gate.mjs:30-31`); PASS requires both (`tests/corpus/corpus-gate.mjs:240`).
- Production acceptance is not available from the gate alone; `verify-provenance.mjs` exits `0` only for `PHYSICAL_VALIDATION_ACCEPTED` and requires a valid signed institutional authorization.
- The production verifier rejects test-mode flags, synthetic identities, test records, and test trust anchors.

### 4.3 Governance parser check

A read-only call to `readRealInstitutionalGate()` returned:

```text
total: 13
openCount: 13
approvedCount: 0
notApplicableCount: 0
releaseApproved: false
source: real_governance_files
```

Reasons returned: all 13 decisions remain open; every decision must be approved or not applicable; no institutional release marker was recorded; the checklist still contains `COLLECTION RELEASE: BLOCKED`; the release decision record is incomplete.

## 5. Evidence classification

Detailed file-level classification is in `STAGE_3_P2_10_CORPUS_EVIDENCE_INVENTORY.md`.

| Class | Count | P2.10 usable? |
|---|---:|---|
| Genuine physical-validation photographs | 0 | No evidence exists. |
| Genuine physical-validation manifests | 0 | No evidence exists. |
| Genuine physical labels and adjudications | 0 | No evidence exists. |
| Synthetic corpus images | 60 | No. Declared `synthetic_test`; test-only. |
| Synthetic governance records | 13 | No. Explicitly simulated. |
| Digital/generated worked-exam files | 37 | No. Generated PDFs/PNGs and support files; not physical captures. |
| Legacy/example images and truth file | 4 | No. No P2.10 provenance, manifest, or complete labels. |
| Empty/in-repo corpus locations | `tests/corpus/images/` empty; `tests/corpus/manifest.csv` absent | No. |

The synthetic corpus is internally consistent (60 rows, 40/10/10, 60 distinct hashes, all hashes match), but it remains synthetic and test-only. It cannot be relabelled into physical evidence.

## 6. Governance blockers

All of the following remain `OPEN`:

| ID | Topic |
|---|---|
| OD-01 | Consent and authorization |
| OD-02 | Permitted purpose and reuse |
| OD-03 | Participation, withdrawal, and non-participation |
| OD-04 | Data custodian, operators, and access |
| OD-05 | External storage, encryption, and transfer |
| OD-06 | Retention period |
| OD-07 | Deletion |
| OD-08 | Withdrawal handling and derived data |
| OD-09 | Backup and recovery |
| OD-10 | Accidental identifying content |
| OD-11 | Labellers and adjudicator |
| OD-12 | Authorization to begin physical collection |
| OD-13 | Incident escalation |

Consequences:

- Collection must not begin.
- No real student work should be collected, photographed, imported, opened, processed, copied, or retained.
- No external corpus directory, custodian, access arrangement, encryption, retention, deletion, backup, labeller appointment, adjudicator, or incident process is approved.
- The institutional sign-off remains pending and unsigned.
- Collection release remains `COLLECTION RELEASE: BLOCKED`.

## 7. Risks and observations

1. **`Worked exam files/` contains apparent personal data.** The local-only directory includes 15 generated PDFs and 15 generated PNGs, plus support files. Its ground-truth CSV includes apparent student names and numeric roll-like identifiers. These values were not reproduced in this audit. The directory is untracked and is not covered by a `.gitignore` rule. It must not be staged, committed, copied into a corpus, or treated as P2.10 evidence.
2. **The worked-exam pack is not the P2.10 instrument.** It is a 50-question generated pack, not the 25-question EVB-S25 corpus; its labels are generated ground truth, not independent physical-sheet labels.
3. **`tests/corpus/truth.csv` is an orphan label fragment.** It has six image/answer rows, references `sheet01.jpg` to `sheet06.jpg` that are not present, and lacks `evidenceClass`, SHA-256, category, metadata, and independent labels. It is not a valid manifest.
4. **The repository corpus directory is empty by design.** `tests/corpus/images/` contains no files. The corrected procedure forbids physical corpus storage inside the repository.
5. **Synthetic artefacts must not be promoted.** Relabelling synthetic fixtures, upscaling them, or removing markers is explicitly outside the accepted boundary; the procedure states that automated controls cannot prove physical origin and that human provenance verification is mandatory.
6. **No calibration decision is justified.** Without a valid physical corpus, there is no accuracy or silent-rate measurement and no basis to change recognition thresholds.

## 8. What can be prepared without physical captures

Already prepared and usable as technical or governance preparation:

- The corrected procedure and storage rule.
- The manifest schema and fail-closed gate.
- The external-path containment and synthetic-fingerprint controls.
- The governance approval package, recommendations, sign-off template, and release checklist.
- The human provenance and institutional authorization verifier.

Still requiring owner or institution action:

- All 13 owner decisions and the signed release authorization.
- External storage location, custodian, access matrix, encryption, transfer, retention, deletion, backup, and incident arrangements.
- Appointment and independence evidence for two labellers and an adjudicator.
- A named independent provenance reviewer.
- A production trust anchor and signed institutional authorization envelope.

No agent action can substitute for those institutional decisions.

## 9. Exit criteria for P2.10

P2.10 can move out of `UNVERIFIED` only when:

1. All applicable `OD-01` to `OD-13` decisions are approved or explicitly not applicable with reasons.
2. The institutional sign-off and collection release are recorded.
3. A complete external 60-photo physical corpus is collected and its manifest validates.
4. Two independent labellers and the adjudicator have produced complete truth.
5. The gate measures at least 98% per-mark accuracy and at most 0.5% silent-error rate.
6. An independent human provenance review is accepted for the exact manifest and image hashes.
7. A valid signed institutional authorization is verified.
8. The verifier returns `PHYSICAL_VALIDATION_ACCEPTED`.

Until all eight conditions hold, the correct status is `UNVERIFIED` and the collection release status is `BLOCKED`.

## 10. Audit limitations

- This audit inspected the repository and the local untracked directories only.
- No physical corpus, institutional approval record, signed consent, trust anchor, or provenance review was available.
- No recognition measurement was run because there was no valid physical corpus.
- No synthetic simulation was rerun; synthetic evidence was classified by inspection and checksum, not accepted as validation.
- The audit cannot authenticate people, signatures, institutions, consent, capture custody, or the physical origin of any image.

## 11. Commands used

```powershell
git status --short
npm run corpus-gate
npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only
node --input-type=module -e "import {readRealInstitutionalGate} from './tests/corpus/human-provenance.mjs'; console.log(JSON.stringify(readRealInstitutionalGate(), null, 2));"
Get-FileHash -Algorithm SHA256 ...
```

No commit, push, deploy, dependency change, code change, threshold change, Firebase change, physical capture, or P3.5 work was performed.
