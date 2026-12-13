# SIM_13 — Simulated OD-01 to OD-13 Decisions Completed

> SYNTHETIC — NOT A REAL INSTITUTIONAL RECORD — NOT VALID FOR DATA COLLECTION

**Fictional entity:** SYNTHETIC PAKISTANI HIGHER-EDUCATION INSTITUTION — TEST ENTITY 001
**Record status:** SIMULATED RECORD — SYNTHETIC TEST ONLY
**Simulated role:** TEST PERSON I — Simulated Release Authority
**Simulated reference:** SIM-OD-001
**Simulated date:** 2026-12-01
**Simulated validity:** 2026-12-01 to 2027-12-01 (simulation only)

## Scope

This record resolves the thirteen owner decisions inside the synthetic simulation only. The actual project register tests/corpus/P2.10_OWNER_DECISIONS.md must remain unchanged with all thirteen decisions OPEN.

## Simulated decisions

| ID | Topic | Original meaning (preserved) | Simulated approving role | Simulated recommendation | Simulated decision | Supporting synthetic record | Simulated approval date | Conditions |
|---|---|---|---|---|---|---|---|---|
| OD-01 | Consent and authorisation | Who obtains consent or other required authorization, which instrument is required (consent, institutional approval, ethics/IRB), who may participate (including minors/protected groups), and what participants must be told. | TEST PERSON B — Ethics Review Chair | Require simulated ethics approval and synthetic participant information/consent before any simulated capture; exclude minors; use only SYN-P01 to SYN-P05. | APPROVED — SIMULATION ONLY | SIM_02_ETHICS_REVIEW_DECISION.md; SIM_09_PARTICIPANT_INFORMATION.md; SIM_10_CONSENT_RECORDS_SYNTHETIC.md | 2026-12-01 | Synthetic participants only; no real students, minors or personal data; no real consent form. |
| OD-02 | Permitted purpose and reuse | State the permitted purpose of the corpus (P2.10 measurement only or broader) and whether reuse for future calibration, model work or research is permitted. | TEST PERSON A — Institutional Project Owner | Permit the synthetic P2.10 workflow simulation only; prohibit real corpus reuse, model training and research reuse. | APPROVED — SIMULATION ONLY | SIM_01_INSTITUTIONAL_PROJECT_APPROVAL.md | 2026-12-01 | Synthetic workflow validation only; no real-data reuse. |
| OD-03 | Participation, withdrawal and non-participation | State how participation is voluntary, how a participant withdraws, through whom, in what timeframe, and how non-participants are protected from pressure or penalty. | TEST PERSON B — Ethics Review Chair | Simulated participation is voluntary; refusal and withdrawal are permitted; the synthetic custodian acknowledges within five working days; no penalty. | APPROVED — SIMULATION ONLY | SIM_02_ETHICS_REVIEW_DECISION.md; SIM_09_PARTICIPANT_INFORMATION.md; SIM_11_WITHDRAWAL_SIMULATION.md | 2026-12-01 | Synthetic participants only; refusal/withdrawal scenarios are simulated, not real. |
| OD-04 | Data custodian, operators and access | Name the data custodian, authorised operators, exact external corpus directory, least-privilege roles, and access-revocation procedure. | TEST PERSON D — Data Custodian | Use TEST PERSON D as synthetic custodian; keep simulated storage inside tests/corpus/synthetic-governance or a temporary external copy; least-privilege test roles; no real accounts. | APPROVED — SIMULATION ONLY | SIM_04_DATA_CUSTODY_APPROVAL.md | 2026-12-01 | No real storage location, accounts or permissions; synthetic test roles only. |
| OD-05 | External storage, encryption and transfer | Approve the external storage location, encryption at rest/in transit, approved transfer methods, and prohibitions on public links, personal messaging/cloud accounts and Git/GitHub storage. | TEST PERSON E — IT/Security Reviewer with TEST PERSON C — Data Protection Reviewer | Keep the synthetic corpus in the isolated test area; use a temporary external copy only for the real gate; no public/personal/cloud/Git transfer. | APPROVED — SIMULATION ONLY | SIM_03_PRIVACY_REVIEW.md; SIM_05_IT_SECURITY_APPROVAL.md | 2026-12-01 | No real corpus, real encryption configuration or real transfer channel. |
| OD-06 | Retention period | State the retention start event, the retention duration, and the authoritative basis for that duration. | TEST PERSON F — Records and Retention Officer | Fictional policy: retain synthetic records for 12 months after completion, then securely delete; earlier deletion if the simulation closes. | APPROVED — SIMULATION ONLY | SIM_06_RETENTION_DELETION_APPROVAL.md | 2026-12-01 | Fictional 12-month test policy; not a real institutional rule. |
| OD-07 | Deletion | State the deletion trigger, responsible person, deletion scope (primary storage, working copies, exports, backups), and deletion audit evidence. | TEST PERSON F — Records and Retention Officer | Synthetic custodian deletes all simulation copies; non-personal simulation log records deletion; no real data. | APPROVED — SIMULATION ONLY | SIM_06_RETENTION_DELETION_APPROVAL.md | 2026-12-01 | Applies only to synthetic simulation files. |
| OD-08 | Withdrawal handling and derived data | State how withdrawals are actioned across images, labels, derived measurements and reports, and what derived data may be kept after source deletion. | TEST PERSON C — Data Protection Reviewer | Simulated withdrawal removes synthetic images/labels; only aggregate synthetic results may remain; no real participant data. | APPROVED — SIMULATION ONLY | SIM_06_RETENTION_DELETION_APPROVAL.md; SIM_11_WITHDRAWAL_SIMULATION.md | 2026-12-01 | Synthetic withdrawal scenarios only. |
| OD-09 | Backup and recovery | Approve backup location and custodian, encryption/access, frequency, recovery expectations, backup retention/secure deletion, and a pre-collection restore test. | TEST PERSON E — IT/Security Reviewer | Simulated backup is a local test copy under the same isolation; restore test uses synthetic files only; deletion scope includes the test copy. | APPROVED — SIMULATION ONLY | SIM_05_IT_SECURITY_APPROVAL.md | 2026-12-01 | No real backup infrastructure or real data. |
| OD-10 | Accidental identifying content | Define detection, quarantine, removal and reporting for images containing names, signatures, faces, screens or location clues, and the semantic anonymisation rule. | TEST PERSON C — Data Protection Reviewer | Use synthetic image inspection/quarantine; synthetic images contain only generated patterns and a synthetic notice; no identity key. | APPROVED — SIMULATION ONLY | SIM_03_PRIVACY_REVIEW.md; SIM_07_INCIDENT_RESPONSE_APPROVAL.md | 2026-12-01 | Synthetic patterns only; no real identifying content. |
| OD-11 | Labellers and adjudicator | Appoint two independent labellers and a third-person adjudicator, and state how independence is evidenced. | TEST PERSON G — Labelling Supervisor | Use TEST PERSON G as Labeller A, TEST PERSON J as Labeller B, and TEST PERSON H as third adjudicator; record simulated independence declarations. | APPROVED — SIMULATION ONLY | SIM_08_LABELLER_DESIGNATION.md | 2026-12-01 | Synthetic test roles only; no real labellers. |
| OD-12 | Authorization to begin physical collection | Explicit written approval to begin P2.10 physical collection under the approved procedure, storage and policy decisions. | TEST PERSON I — Simulated Release Authority | Approve the simulation release only after all synthetic prerequisites are present; the real collection release remains blocked. | APPROVED — SIMULATION ONLY | SIM_12_FINAL_RELEASE_APPROVAL.md | 2026-12-01 | SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY; REAL COLLECTION RELEASE: BLOCKED. |
| OD-13 | Incident escalation | Name institutional contacts, escalation owners and timelines for identifying content, wrong-location upload, unauthorised access, lost/compromised devices, withdrawal and hash/integrity failures. | TEST PERSON C — Data Protection Reviewer with TEST PERSON E — IT/Security Reviewer | Use a simulated incident route with TEST PERSON D first, then C and E; synthetic incident log; no real notification or unapproved upload. | APPROVED — SIMULATION ONLY | SIM_07_INCIDENT_RESPONSE_APPROVAL.md | 2026-12-01 | Synthetic incident exercise only; no real incident or external notification. |

## Mandatory status statement

- **Simulation OD status:** all thirteen decisions APPROVED — SIMULATION ONLY.
- **Actual project OD status:** all thirteen decisions remain OPEN.
- **Real collection release:** COLLECTION RELEASE: BLOCKED.
- **Simulation release:** SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY.

No simulated approval may be copied into the real register or treated as real institutional evidence.

---

**Simulated approval / signature:** SIMULATED APPROVAL — NO REAL SIGNATURE
**Role:** TEST PERSON I — Simulated Release Authority

> SYNTHETIC — NOT A REAL INSTITUTIONAL RECORD — NOT VALID FOR DATA COLLECTION
