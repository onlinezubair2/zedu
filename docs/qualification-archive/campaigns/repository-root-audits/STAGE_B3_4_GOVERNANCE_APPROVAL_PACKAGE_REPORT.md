# STAGE B3.4 - Institutional Governance Approval Package Report

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.4 - governance documentation, evidence reconciliation and approval-package preparation
**Implementation type:** documentation only
**Physical data collection:** NOT AUTHORISED
**Final classification:** `B3.4 PASS — GOVERNANCE PACKAGE PREPARED; INSTITUTIONAL APPROVALS PENDING`

> This stage prepared governance documentation only. No real photographs or personal data were collected, processed, copied or opened. No physical corpus collection was started. No commit or push occurred.

---

## 1. Documents inspected

| Document | Status | Use in this stage |
|---|---|---|
| `tests/corpus/P2.10_COLLECTION_READINESS.md` | Present | Readiness checklist, technical/governance separation, open-decision links |
| `tests/corpus/P2.10_OWNER_DECISIONS.md` | Present | Actual OD-01 to OD-13 definitions and current `OPEN` statuses |
| `tests/corpus/P2.10_PROCEDURE.md` | Present | Controlling corpus composition, storage, labelling, manifest and pass/fail requirements |
| `tests/corpus/PHYSICAL_VALIDATION_STEPS.md` | Present | Confirmed superseded; not used for collection |
| `STAGE_B3_0_IMPLEMENTATION_REPORT.md` | Present | Original readiness/decision-register preparation |
| `STAGE_B3_1_SOURCE_AUDIT_REPORT.md` | **ABSENT** | Named in the B3.4 directive but not present in the repository |
| `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md` | Present | Actual B3.1 audit file; used instead of the absent name, without substituting its contents silently |
| `STAGE_B3_2_IMPLEMENTATION_REPORT.md` | Present | Truth/denominator/filesystem/normalisation corrections and synthetic verification |
| `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md` | Present | Symlink verification, scoring hardening, CI workflow and run `49128968387` |
| `DECISIONS.md` D-028 | Present | Real-sheet corpus is a release gate; physical evidence remains required |
| `06-phase-2-sheet-recognition.md` §6.10 | Present | P2.10 composition, ground truth, manifest, privacy and timing requirements |
| `11-risk-register.md` §11.8 | Present | Corpus and relay privacy posture; local-first context |
| `13-review-remediation.md` §13.4 | Present | P2.10 open-item flag and release-gate wording |
| `README.md` P2.10 status | Present | Inspected; records B3.1 findings but not yet the B3.2/B3.3 corrections |
| `docs/limitations.md` | Present | Inspected for existing privacy/output limitations |

No named source document was silently substituted. The B3.1 name discrepancy is recorded in this report and in the governance package's source reconciliation.

### Documentation conflict recorded

`README.md` still states that B3.1 found blocking defects and that corrective work is required. B3.2 corrected those source defects and B3.3 verified the controls on Windows, Linux and GitHub Actions. The README statement is historically accurate for the B3.1 point in time but is stale as a current status. This report recommends a future README status update; the README was not edited in B3.4 because this stage's package is the authoritative governance deliverable and the historical evidence should not be erased.

---

## 2. Documents created or updated

### Created

- `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md` - main institution-facing approval package covering purpose, composition, anonymisation, collection/transfer/storage/access, retention/deletion/withdrawal, backup, incidents, labelling, manifest/SHA-256, external storage, exclusions, approval responsibilities and pre-collection conditions.
- `tests/corpus/P2.10_GOVERNANCE_RECOMMENDATIONS.md` - recommended safe defaults for every OD-01 to OD-13, preserving identifiers and meaning, with approving roles, evidence expectations and blocker status.
- `tests/corpus/P2.10_INSTITUTIONAL_SIGNOFF.md` - printable approval record with all institutional fields blank or `PENDING INSTITUTIONAL APPROVAL`.
- `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` - fail-closed release checklist ending in `COLLECTION RELEASE: BLOCKED`.
- `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md` - this report.

### Updated (cross-reference only; no status change)

- `tests/corpus/P2.10_COLLECTION_READINESS.md` - added a B3.4 governance-package cross-reference and an explicit statement that the package does not approve any decision.
- `tests/corpus/P2.10_OWNER_DECISIONS.md` - added the B3.4 documents to the related-document list. All thirteen statuses remain `OPEN`; no answer, approver or date was added.

No previous stage report was overwritten. No application source, test assertion, corpus-composition rule, recognition threshold or scoring behaviour was changed.

---

## 3. OD-01 through OD-13 reconciliation

All thirteen decisions remain `OPEN` in the actual register. The table below records their current status and the recommended safe default prepared for institutional review. None of these recommendations is an approval.

| ID | Topic | Current status | Recommended safe default | Pre-collection blocker |
|---|---|---|---|---|
| OD-01 | Consent and authorisation | `OPEN` | Institutional/ethics approval plus participant information/consent where required; exclude minors unless additional approval | Yes |
| OD-02 | Permitted purpose and reuse | `OPEN` | P2.10 validation only; no reuse or model training without new approval | Yes |
| OD-03 | Participation, withdrawal and non-participation | `OPEN` | Voluntary; no penalty; withdrawal through custodian; remove images/labels | Yes |
| OD-04 | Data custodian, operators and access | `OPEN` | One accountable custodian; named least-privilege roles; no shared accounts | Yes |
| OD-05 | External storage, encryption and transfer | `OPEN` | Institution-managed encrypted storage; approved transfer; no personal/public/Git channels | Yes |
| OD-06 | Retention period | `OPEN` | Recommended maximum 12 months from collection completion; earlier after acceptance where possible | Yes |
| OD-07 | Deletion | `OPEN` | Custodian deletes all copies including backups; non-personal deletion evidence | Yes |
| OD-08 | Withdrawal handling and derived data | `OPEN` | Remove source images/labels; derived data only if aggregate/non-identifying and approved | Yes |
| OD-09 | Backup and recovery | `OPEN` | Encrypted institution backups under the same controls; restore test before collection | Yes |
| OD-10 | Accidental identifying content | `OPEN` | Quarantine, remove, report, re-capture; no identity key in repository | Yes |
| OD-11 | Labellers and adjudicator | `OPEN` | Two independent labellers; third adjudicator; written independence declarations | Yes |
| OD-12 | Authorization to begin physical collection | `OPEN` | Final signed release only after all other blockers are evidenced | Yes (final gate) |
| OD-13 | Incident escalation | `OPEN` | Role-based escalation route, containment and no unapproved uploads | Yes |

Cross-check result: the register and the recommendations document both contain exactly OD-01 to OD-13, with no missing, extra or renumbered identifiers. The register contains thirteen `OPEN` statuses and zero `APPROVED` rows.

---

## 4. Recommended institutional defaults

The full reasoning, approving role and evidence requirement for each decision are in `P2.10_GOVERNANCE_RECOMMENDATIONS.md`. The recommended defaults are:

1. **Consent/authorisation:** documented institutional/ethics approval; participant information and consent where required, or an approved waiver; minors excluded unless additional safeguards are approved.
2. **Purpose:** P2.10 validation only; any reuse, model training or research requires a new institutional approval.
3. **Participation:** voluntary; no academic or other penalty for non-participation; withdrawal through the custodian with removal of images and labels.
4. **Custodian/access:** one accountable Data Custodian; named least-privilege roles; individual accounts; access review and revocation before and during collection.
5. **Storage/transfer:** institution-managed encrypted storage outside the repository; approved encrypted transfer; no public links, personal accounts, email attachments, Git/GitHub or unapproved services.
6. **Retention:** recommended maximum 12 months from collection completion, with earlier deletion (recommended 90 days after P2.10 acceptance and closure of re-audit obligations); institution policy controls.
7. **Deletion:** all copies including backups; non-personal deletion evidence; deletion possible per participant through the manifest.
8. **Withdrawal/derived data:** remove source images and labels; retain derived data only if aggregate, non-identifying and approved.
9. **Backup/recovery:** encrypted institution-approved backups under the same access controls; restore test before collection; backups in deletion scope.
10. **Accidental identifying content:** pre-ingest inspection, quarantine, removal, reporting, re-capture under a clean code; no identity key in the repository.
11. **Labelling:** two independent labellers, separate work, no expected-key access where feasible; a third adjudicator for disagreements; written independence declarations.
12. **Final release:** only an authorised institutional approver may sign OD-12 after all other blockers and the release checklist are evidenced.
13. **Incident escalation:** role-based route, containment first, custodian and privacy/IT escalation, no unapproved uploads; institutional legal notification duties are determined by the institution.

These are recommendations for institutional review. No institution has adopted them through this stage.

---

## 5. Approvals still outstanding

Every decision remains outstanding:

- **Ethics/IRB and institutional owner:** OD-01, OD-02, OD-03 (with the Privacy/Data Protection Officer reviewing participant information).
- **Institutional owner and IT security:** OD-04 (with privacy review of access policy).
- **IT security and privacy:** OD-05, OD-09, OD-13.
- **Records management and privacy:** OD-06, OD-07, OD-08.
- **Project lead with institutional oversight:** OD-10, OD-11.
- **Authorised institutional approver:** OD-12, after all other blockers and the release checklist.

No owner answer, approver name, approval date, consent record, signature or institutional policy was invented. The institutional sign-off form remains entirely `PENDING INSTITUTIONAL APPROVAL`.

---

## 6. Collection release checklist status

`tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` is fail-closed:

- Current status: **`COLLECTION RELEASE: BLOCKED`**.
- All thirteen OD rows: `NOT EVIDENCED`.
- All twelve operational prerequisites: `NOT EVIDENCED`.
- Technical controls (external-path containment, manifest/truth/checksum validation, denominator integrity, Linux symlink verification, required-symlink CI) are listed as available technical evidence, but explicitly cannot release collection.
- No software command, synthetic test, CI run or successful build may change the release status.

---

## 7. Verification results

| Check | Result |
|---|---|
| `git diff --check` | Exit 0; line-ending conversion warnings only |
| OD identifier cross-check | 13/13 identifiers present in both the register and recommendations; no renumbering, missing or extra IDs |
| Decision status check | All 13 register statuses remain `OPEN`; zero `APPROVED` rows; no answer/approver/date added |
| Recommendations completeness | 13 OD sections; each records status, issue, default, reason, approving role, evidence and blocker |
| Release checklist cross-check | Every mandatory governance and operational condition from the directive is present; final status is `COLLECTION RELEASE: BLOCKED` |
| No implied approval | Sign-off fields are blank or `PENDING INSTITUTIONAL APPROVAL`; no consent or approval record was created |
| No personal data introduced | No photographs, corpus images, participant data, identity keys or consent records were added |
| Code/test integrity | No application code, test threshold, scoring/recognition rule, corpus composition or synthetic fixture was changed |
| Application test suite | Not run; no application code changed, so no full suite was required by the directive |
| Pre-existing user material | Preserved; untracked user files were not modified or removed |
| Commit/push | None |

---

## 8. Files changed

Created:

- `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`
- `tests/corpus/P2.10_GOVERNANCE_RECOMMENDATIONS.md`
- `tests/corpus/P2.10_INSTITUTIONAL_SIGNOFF.md`
- `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md`
- `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md`

Updated (cross-reference only):

- `tests/corpus/P2.10_COLLECTION_READINESS.md`
- `tests/corpus/P2.10_OWNER_DECISIONS.md`

No existing stage report was overwritten.

---

## 9. Confirmation: no real participant data

No real photographs or personal data were collected, copied, opened, processed, imported, stored or transmitted in this stage. The corpus directory was not created. No identity key, consent record, participant code mapping or institutional approval was created. All examples are documentation placeholders.

---

## 10. Confirmation: no commit or push

No commit, push, merge, rebase, reset, clean, checkout or stash was performed. The working tree contains only the new B3.4 documents, the two cross-reference updates, and the pre-existing untracked user material that was preserved.

---

## Final classification

`B3.4 PASS — GOVERNANCE PACKAGE PREPARED; INSTITUTIONAL APPROVALS PENDING`

This PASS means the governance package is complete and internally consistent. It does **not** mean that any institution has approved collection, that any OD decision is approved, that the corpus exists, or that P2.10, P3.5, M3 or a release gate is complete. Physical collection remains blocked and unauthorised.
