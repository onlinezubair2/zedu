# STAGE B3.6 - Synthetic Pakistani Institutional Governance and Corpus Simulation

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.6 - synthetic institutional records, test-data generation, governance simulation and automated gate validation
**Real institutional approval:** NOT OBTAINED
**Real participant recruitment:** NOT AUTHORIZED
**Real physical corpus collection:** NOT AUTHORIZED
**Commit/push:** NOT AUTHORIZED
**Final classification:** `B3.6 PASS — SYNTHETIC GOVERNANCE AND CORPUS SIMULATION VERIFIED`

> All institutional identities, approvals, signatures, participants, consent records, images and results in this stage are synthetic. No document in this stage is a real institutional approval, ethics decision, consent record or permission to collect real data. The real OD-01 to OD-13 register remains OPEN and the real collection release remains `COLLECTION RELEASE: BLOCKED`.

---

## 1. Fictional institutional scenario

The scenario uses the exact fictional entity:

**SYNTHETIC PAKISTANI HIGHER-EDUCATION INSTITUTION — TEST ENTITY 001**

It is deliberately generic and is not associated with Iqra University, any real university, hospital, ethics committee or Pakistani public authority. All role identities are test labels:

- TEST PERSON A — Institutional Project Owner.
- TEST PERSON B — Ethics Review Chair.
- TEST PERSON C — Data Protection Reviewer.
- TEST PERSON D — Data Custodian.
- TEST PERSON E — IT/Security Reviewer.
- TEST PERSON F — Records and Retention Officer.
- TEST PERSON G — Labelling Supervisor.
- TEST PERSON H — Independent Adjudicator.
- TEST PERSON I — Simulated Release Authority.
- TEST PERSON J — Synthetic Labeller B (additional synthetic role created solely to provide a second independent labeller).

Every record carries the mandatory notice:

`SYNTHETIC — NOT A REAL INSTITUTIONAL RECORD — NOT VALID FOR DATA COLLECTION`

Every approval/signature field carries:

`SIMULATED APPROVAL — NO REAL SIGNATURE`

No realistic signatures, seals, logos, official stamps, registration numbers or purported HEC/IRB/government references were created.

---

## 2. Synthetic records inventory

All records are under `tests/corpus/synthetic-governance/`.

| Record | Purpose |
|---|---|
| `SIM_01_INSTITUTIONAL_PROJECT_APPROVAL.md` | Fictional project ownership, purpose, limited scope and simulated institutional approval |
| `SIM_02_ETHICS_REVIEW_DECISION.md` | Simulated ethics review, participant category, risks, safeguards, consent/withdrawal and conditions |
| `SIM_03_PRIVACY_REVIEW.md` | Data inventory, minimisation, pseudonymity, access, transfer, encryption, breach and retention |
| `SIM_04_DATA_CUSTODY_APPROVAL.md` | Simulated custodian, isolated storage, roles, least privilege and backup restrictions |
| `SIM_05_IT_SECURITY_APPROVAL.md` | Storage security, encryption, access, backup/restoration, audit and integrity |
| `SIM_06_RETENTION_DELETION_APPROVAL.md` | Fictional 12-month retention, withdrawal, deletion evidence and backup expiry |
| `SIM_07_INCIDENT_RESPONSE_APPROVAL.md` | Incident categories, containment, escalation, log, remediation and closure |
| `SIM_08_LABELLER_DESIGNATION.md` | Two synthetic independent labellers, third adjudicator, independence and conflict declarations |
| `SIM_09_PARTICIPANT_INFORMATION.md` | Synthetic participant information, voluntary participation, refusal and withdrawal |
| `SIM_10_CONSENT_RECORDS_SYNTHETIC.md` | Synthetic consent/refusal/withdrawal examples for SYN-P01 to SYN-P05 |
| `SIM_11_WITHDRAWAL_SIMULATION.md` | Refusal, pre-collection withdrawal, post-creation withdrawal and aggregated-data handling |
| `SIM_12_FINAL_RELEASE_APPROVAL.md` | Simulated final release with explicit real-collection block |
| `SIM_13_OWNER_DECISIONS_COMPLETED.md` | All thirteen OD decisions resolved inside the simulation only |

Supporting code and fixtures:

- `od-data.mjs` — synthetic OD data, roles, notices and release strings.
- `simulation.mjs` — governance evaluator, synthetic PNG/manifest generator, real-gate validation, scoring edge cases and recognition-to-scoring fixture.
- `simulate.mjs` — explicit test-only CLI entry point.
- `generate-records.mjs` — deterministic record generator.
- `corpus/` — 60 generated PNG fixtures and `manifest.csv`.
- `README.md` — isolation and usage note.

---

## 3. OD-01 to OD-13 simulated decisions

`SIM_13_OWNER_DECISIONS_COMPLETED.md` resolves all thirteen decisions with the original identifiers and meanings. All thirteen are marked `APPROVED — SIMULATION ONLY` for the simulation. The real register was not modified.

| ID | Topic | Simulated decision | Supporting synthetic record |
|---|---|---|---|
| OD-01 | Consent and authorisation | `APPROVED — SIMULATION ONLY` | SIM_02; SIM_09; SIM_10 |
| OD-02 | Permitted purpose and reuse | `APPROVED — SIMULATION ONLY` | SIM_01 |
| OD-03 | Participation, withdrawal and non-participation | `APPROVED — SIMULATION ONLY` | SIM_02; SIM_09; SIM_11 |
| OD-04 | Data custodian, operators and access | `APPROVED — SIMULATION ONLY` | SIM_04 |
| OD-05 | External storage, encryption and transfer | `APPROVED — SIMULATION ONLY` | SIM_03; SIM_05 |
| OD-06 | Retention period | `APPROVED — SIMULATION ONLY` | SIM_06 |
| OD-07 | Deletion | `APPROVED — SIMULATION ONLY` | SIM_06 |
| OD-08 | Withdrawal handling and derived data | `APPROVED — SIMULATION ONLY` | SIM_06; SIM_11 |
| OD-09 | Backup and recovery | `APPROVED — SIMULATION ONLY` | SIM_05 |
| OD-10 | Accidental identifying content | `APPROVED — SIMULATION ONLY` | SIM_03; SIM_07 |
| OD-11 | Labellers and adjudicator | `APPROVED — SIMULATION ONLY` | SIM_08 |
| OD-12 | Authorization to begin physical collection | `APPROVED — SIMULATION ONLY` | SIM_12 |
| OD-13 | Incident escalation | `APPROVED — SIMULATION ONLY` | SIM_07 |

The simulated decisions are not evidence for the real gate and may not be copied into the real register.

---

## 4. Actual OD-01 to OD-13 status confirmation

The actual register `tests/corpus/P2.10_OWNER_DECISIONS.md` remains unchanged:

- **13 OPEN decisions.**
- **0 APPROVED decisions.**
- Owner answers, approvers and dates remain blank.
- The actual collection release checklist remains `COLLECTION RELEASE: BLOCKED`.

The simulation harness reads and hashes the real register and checklist before and after execution; both hashes were unchanged.

---

## 5. Synthetic corpus inventory

`tests/corpus/synthetic-governance/corpus/` contains:

- **40 core fixtures:** five synthetic participants (`SYN-P01` to `SYN-P05`) × two simulated phones (`SYN-PHONE-A`, `SYN-PHONE-B`) × two lighting conditions (`SYN-LIGHT-DAY`, `SYN-LIGHT-TUBE`) × two instruments (`SYN-PEN`, `SYN-PENCIL`).
- **10 photocopy fixtures:** `SYN-photocopy-01.png` to `SYN-photocopy-10.png`, all with one simulated copier identifier `SYN-COPIER-01`.
- **10 tilted fixtures:** `SYN-tilted-01.png` to `SYN-tilted-10.png`, captured through the `input-capture` path.
- At least two simulated printers (`SYN-PRINTER-A`, `SYN-PRINTER-B`) and two paper stocks (`SYN-PAPER-A`, `SYN-PAPER-B`).
- **60 PNG files + one manifest** (61 files total).

Each image is a deterministic 64×64 synthetic RGB pattern with a PNG `tEXt` comment containing:

`SYNTHETIC - NOT A REAL INSTITUTIONAL RECORD - NOT VALID FOR DATA COLLECTION`

All filenames begin with `SYN-`. No real photograph, student, classroom, answer sheet, face or institutional document is used.

The manifest uses the real `MANIFEST_COLUMNS` contract and 25-token truth records with only `A`, `B`, `C`, `D` and `-` tokens.

---

## 6. Manifest and image integrity

The generated manifest was validated with the actual `validateCorpus` function:

| Check | Result |
|---|---|
| Rows | 60 |
| Core | 40 |
| Degraded photocopy | 10 |
| Degraded tilted | 10 |
| Copier count | 1 (`SYN-COPIER-01`) |
| Participants | 5 |
| Phones | 2 |
| Printers | 2 |
| Papers | 2 |
| Core combinations | 40 |
| Truth tokens | Exactly 25 per row |
| SHA-256 format | Lowercase 64-hex for every row |
| SHA-256 content | Matches every generated image |
| Synthetic filenames | All start with `SYN-` |
| Image format | Valid PNG signature and synthetic `tEXt` label |

The canonical simulation corpus is inside the repository test area. The real gate correctly rejects it with `CORPUS_DIR_INSIDE_REPO`. A temporary external copy outside the repository was validated with the same real gate and passed with the counts above; the temporary copy was removed afterwards.

---

## 7. Recognition and scoring test results

The simulation executed the actual `scoreImage` implementation and the actual shared-geometry recognition path.

| Case | Result |
|---|---|
| All correct | 100 total / 100 correct |
| One incorrect mark | 100 / 98 |
| Multiple incorrect marks | 100 / 94 |
| Missing question reads | 100 / 92; 2 missing questions |
| Partial option reads | 100 / 97 |
| Review-routed marks | 100 / 96; 4 review marks; 1 review question |
| Duplicate reads | `SCORING_DUPLICATE_READ` |
| Unknown option identifier | `SCORING_UNKNOWN_OPTION` |
| Unknown question identifier | `SCORING_UNKNOWN_QUESTION` |
| Invalid read state | `SCORING_INVALID_STATE` |
| Malformed truth | `CORPUS_TRUTH_LENGTH` and `CORPUS_TRUTH_TOKEN` |
| Image integrity failure | `CORPUS_CHECKSUM` |
| Missing image | `CORPUS_FILE_MISSING` |
| Invalid manifest metadata | `CORPUS_METADATA` |
| Copier diversity violation | `CORPUS_COPIER_MULTIPLE` |
| Path traversal | `CORPUS_FILE_PATH` |
| Symlink escape | **SKIPPED on this Windows host** (file symlinks unavailable); not reported as passed |
| Synthetic recognition (clean) | 100 total / 100 correct |
| Synthetic recognition (incomplete) | 100 total / 80 correct; 5 missing; 80% accuracy |

The incomplete-recognition result remains 80/100 rather than an inflated 100/100, confirming denominator integrity. These are synthetic results only and are not real-world accuracy evidence.

---

## 8. Positive scenario results

Scenario A supplied all thirteen simulated decisions and all supporting records.

Result:

`SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY`

The simulation then generated and validated its isolated synthetic corpus and executed the recognition/scoring cases. The real collection release remained:

`COLLECTION RELEASE: BLOCKED`

---

## 9. Negative scenario results

The simulation exercised these negative conditions:

| Negative condition | Simulation result |
|---|---|
| Missing ethics approval | `SIMULATION RELEASE: BLOCKED` |
| Missing privacy review | `SIMULATION RELEASE: BLOCKED` |
| Missing data custodian | `SIMULATION RELEASE: BLOCKED` |
| Missing retention approval | `SIMULATION RELEASE: BLOCKED` |
| Missing incident procedure | `SIMULATION RELEASE: BLOCKED` |
| Missing labeller designation | `SIMULATION RELEASE: BLOCKED` |
| Missing final release approval | `SIMULATION RELEASE: BLOCKED` |
| Expired simulated approval | `SIMULATION RELEASE: BLOCKED` |
| Conflicting approval conditions | `SIMULATION RELEASE: BLOCKED` |
| Invalid/unrecognised evidence | `SIMULATION RELEASE: BLOCKED` |
| Synthetic approval offered to the real gate | Blocked; real governance unchanged |
| Canonical simulation corpus passed to the real gate | `CORPUS_DIR_INSIDE_REPO` |
| Malformed/negative manifest and scoring cases | Rejected with the real error codes listed in section 7 |

Each missing-record case also recorded a reason containing the missing identifier. The real release remained `COLLECTION RELEASE: BLOCKED` throughout.

---

## 10. Production/simulation isolation evidence

- The canonical synthetic corpus is confined to `tests/corpus/synthetic-governance/corpus/`.
- The real gate rejects that inside-repository path with `CORPUS_DIR_INSIDE_REPO`; the simulation does not weaken this restriction.
- Gate execution uses a temporary external copy under the OS temporary directory, then deletes it.
- Real OD register and release checklist hashes were compared before and after the simulation and were unchanged.
- Real OD status remained 13 `OPEN`, 0 `APPROVED`.
- Real release checklist remained `COLLECTION RELEASE: BLOCKED`.
- Synthetic records are never written into the real register, real sign-off form or real release checklist.
- Every synthetic record carries the mandatory notice; no synthetic record contains `REAL COLLECTION RELEASE: APPROVED`.
- The simulation CLI is an explicit test-only entry point: `node tests/corpus/synthetic-governance/simulate.mjs`.
- No real collection directory or real corpus file was read, written or copied.

---

## 11. Tests and verification results

| Check | Command | Exit | Result |
|---|---|---:|---|
| Synthetic simulation suite | `node tests/synthetic-governance-selftest.js` | 0 | **145 assertions passed**; symlink negative case skipped on Windows |
| Full self-test suite | `npm test` | 0 | **86 suites / 4,595 assertions**, 0 failures |
| Existing corpus suite (within `npm test`) | `tests/corpus-gate-selftest.js` | 0 | **217 assertions passed** on Windows; symlink tests skipped by OS |
| Simulation CLI | `node tests/corpus/synthetic-governance/simulate.mjs --scenario=all` | 0 | Simulation approved; real release blocked; external gate pass; 60 rows |
| Lint | `npm run lint` | 0 | 0 errors, 0 warnings |
| Module checks | `npm run check` | 0 | 131 modules; 7 bare imports; 7 runtime dependencies |
| Build | `npm run build` | 0 | Green; 520 modules; 64 service-worker files, ~3,045 KB |
| Diff check | `git diff --check` | 0 | PASS; CRLF warnings only |

The Windows host cannot create file symlinks (`EPERM`), so the synthetic symlink negative case was skipped and is not counted as passed. On a symlink-capable Linux runner, the same case is designed to assert `CORPUS_FILE_PATH`; it must be independently executed there before relying on that branch.

---

## 12. Limitations of synthetic data

- The 60 images are deterministic synthetic PNG patterns, not real photographs. They validate the manifest, SHA-256, composition and path rules, not real camera, paper, printer, photocopier or lighting behaviour.
- The recognition-to-scoring exercise uses the shared sheet geometry and an in-memory synthetic image; it is not a browser, camera or physical-sheet validation.
- Synthetic accuracy is not real-world accuracy and must not be presented as P2.10 evidence.
- The fictional institutional records are not legal advice and do not claim compliance with any Pakistani law, HEC rule, university policy or ethics regulation.
- The synthetic participants, consents, approvals and signatures are not real records and are not usable as consent or authorisation.
- The symlink negative case was skipped on this Windows host; Linux execution remains outstanding for this stage.
- The B3.5 project-status snapshot still records 85 suites / 4,450 assertions. B3.6 adds the isolated simulation suite, making the local Windows total 86 suites / 4,595 assertions. A future status reconciliation should update the project counters; no real governance state changed.

---

## 13. Confirmation: no actual participant data

No real student, participant, name, roll number, face, signature, contact detail, identity document, classroom, photograph or institutional document was collected, copied, opened, processed or used. All participant identifiers are synthetic (`SYN-P01` to `SYN-P05`); all images are generated patterns.

---

## 14. Confirmation: no genuine institutional approval

No real institutional approval, ethics decision, data-protection authorisation, consent record, signature, seal, stamp, registration number or release authorisation was created. Every synthetic record carries the mandatory synthetic notice and the simulated signature marker. The real OD register remains OPEN and the real release remains BLOCKED.

---

## 15. Confirmation: real collection remains blocked

The real `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` remains `COLLECTION RELEASE: BLOCKED`. The synthetic `SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY` does not authorise real collection, real participant recruitment, real photography or P2.10 physical validation. P3.5 and M3 remain blocked.

---

## 16. Confirmation: no commit or push

No commit, push, merge, rebase, reset, clean, checkout or stash was performed. The synthetic records, generated corpus and tests remain in the working tree. Pre-existing untracked user material was preserved.

---

## Final classification

`B3.6 PASS — SYNTHETIC GOVERNANCE AND CORPUS SIMULATION VERIFIED`

This PASS is limited to the synthetic simulation. It does not mean that any real institution has approved anything, that real consent exists, that real data was collected, that physical P2.10 validation is complete, or that P3.5/M3 are released. The real collection release remains `COLLECTION RELEASE: BLOCKED`.
