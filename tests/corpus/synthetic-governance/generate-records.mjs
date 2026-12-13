// Generates the synthetic B3.6 governance records.
// Every generated record carries the mandatory synthetic notice.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OD_DECISIONS, SIM_INSTITUTION, SIM_NOTICE, SIM_SIGNATURE,
} from './od-data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

const commonHeader = (title, role, reference, date, validity) => `# ${title}

> ${SIM_NOTICE}

**Fictional entity:** ${SIM_INSTITUTION}
**Record status:** SIMULATED RECORD — SYNTHETIC TEST ONLY
**Simulated role:** ${role}
**Simulated reference:** ${reference}
**Simulated date:** ${date}
**Simulated validity:** ${validity}

`;

const commonFooter = (role) => `
---

**Simulated approval / signature:** ${SIM_SIGNATURE}
**Role:** ${role}

> ${SIM_NOTICE}
`;

function writeRecord(file, title, role, reference, date, validity, body) {
  const text = commonHeader(title, role, reference, date, validity) + body.trim() + '\n' + commonFooter(role);
  fs.writeFileSync(path.join(here, file), text, 'utf8');
}

const date = '2026-12-01';
const validity = '2026-12-01 to 2027-12-01 (simulation only)';

writeRecord(
  'SIM_01_INSTITUTIONAL_PROJECT_APPROVAL.md',
  'SIM_01 — Institutional Project Approval',
  'TEST PERSON A — Institutional Project Owner',
  'SIM-PROJECT-001',
  date,
  validity,
  `
## Project title

Synthetic P2.10 governance and collection-readiness simulation.

## Project purpose

Validate that Zedu's governance, manifest, external-corpus gate and scoring workflow can operate end-to-end on a fully synthetic Pakistani higher-education scenario without any real participant data.

## Limited validation scope

- Simulated institutional, ethics, privacy, custody, storage, retention, incident, labeller and release records.
- A synthetic 40 core + 10 photocopy + 10 tilted corpus with a valid 25-question manifest.
- Synthetic recognition/scoring edge cases and negative governance scenarios.
- Software/workflow validation only. No real institutional approval, real consent, real physical collection or real-world recognition claim.

## Conditions

- Every record carries the mandatory synthetic notice.
- The real OD-01 to OD-13 register remains OPEN.
- The real collection release remains COLLECTION RELEASE: BLOCKED.
- The simulation release does not authorise real collection.
`
);

writeRecord(
  'SIM_02_ETHICS_REVIEW_DECISION.md',
  'SIM_02 — Simulated Ethics Review Decision',
  'TEST PERSON B — Ethics Review Chair',
  'SIM-ETH-001',
  date,
  validity,
  `
## Simulated committee identity

Synthetic Ethics Review Panel — Test Entity 001 (a fictional review body).

## Project purpose reviewed

Synthetic validation of the Zedu P2.10 workflow, using generated answer-sheet images only.

## Participant category

Fictional participants SYN-P01 to SYN-P05. No real students, minors, patients or protected groups.

## Risks and safeguards

- Risk: accidental inclusion of identifying content. Safeguard: generated images only; no names, faces, rolls or real documents.
- Risk: scope creep to real data. Safeguard: real collection release remains BLOCKED; synthetic records are not accepted as real evidence.
- Risk: re-identification. Safeguard: synthetic codes only; no identity key.

## Voluntary participation, refusal and withdrawal

Simulated participation is voluntary. Refusal is permitted without consequence. Withdrawal is simulated through the synthetic Data Custodian and recorded in SIM_11.

## Data minimisation and anonymisation

Only synthetic answer patterns, synthetic role identifiers and manifest metadata are used. No real personal data is collected or processed.

## Image handling and retention

Synthetic images remain in tests/corpus/synthetic-governance or a temporary external copy used only for gate validation. The fictional retention period is 12 months after completion, followed by simulated deletion.

## Incident escalation

Simulated incidents follow SIM_07; no real external notification is made.

## Simulated approval with conditions

APPROVED — SIMULATION ONLY. Conditions: synthetic participants only; no real consent form; no real collection; all outputs remain marked synthetic.
`
);

writeRecord(
  'SIM_03_PRIVACY_REVIEW.md',
  'SIM_03 — Simulated Privacy and Data-Protection Review',
  'TEST PERSON C — Data Protection Reviewer',
  'SIM-PRIV-001',
  date,
  validity,
  `
## Data inventory

Synthetic participant codes, generated image files, manifest metadata, labeller/adjudicator labels and simulated governance records.

## Data minimisation

Collect/use only the synthetic fields needed to test the workflow. No real names, addresses, telephone numbers, roll numbers, identity documents or faces.

## Prohibited personal information

Real student names, roll numbers, faces, signatures, contact details, screens, location clues and institutional stamps are prohibited.

## Pseudonymous identifiers and identity-key separation

Use SYN-P01 to SYN-P05 only. No identity key is created. If a mapping were needed, it would remain outside the corpus and repository under institutional control; the simulation does not create one.

## Access controls and transfer

Role-based synthetic access only; no real accounts. No public links, personal messaging/cloud, email attachments or Git/GitHub transfer of a real corpus.

## Encryption and breach response

The simulation recommends institution-managed encryption at rest and in transit; no real encryption is configured. Simulated incidents follow SIM_07.

## Retention and deletion

Fictional 12-month retention after completion, followed by simulated secure deletion and non-personal deletion evidence (SIM_06).

## Simulated conclusion

APPROVED — SIMULATION ONLY. The simulation does not assert compliance with any real Pakistani law or institutional policy.
`
);

writeRecord(
  'SIM_04_DATA_CUSTODY_APPROVAL.md',
  'SIM_04 — Simulated Data Custody and Access Authorisation',
  'TEST PERSON D — Data Custodian',
  'SIM-CUST-001',
  date,
  validity,
  `
## Simulated custodian

TEST PERSON D — Data Custodian (a test label, not a real person).

## Fictional storage location

Canonical synthetic fixtures: tests/corpus/synthetic-governance/corpus/. Temporary external copy: an OS temporary directory used only for the real corpus gate, then removed. No real collection directory is used.

## Authorised roles

- TEST PERSON D — custodian and deletion authority.
- TEST PERSON A — project owner (read-only oversight).
- TEST PERSON G — Labeller A (read-only synthetic sheets).
- TEST PERSON J — Labeller B (read-only synthetic sheets).
- TEST PERSON H — adjudicator (read-only where required).
- TEST PERSON E — IT/security reviewer (test infrastructure only).

## Least privilege and access review

Synthetic roles only; no real accounts or permissions. Access is reviewed at simulation start and after the scenario. Access is revoked by ending the test process/removing the temporary copy.

## Backup restrictions

Only a local synthetic test copy is permitted. No real backup infrastructure, public storage or unapproved third-party service.

## Public repository prohibition

No real corpus images, real manifest or real participant data may be stored in the repository. Synthetic fixtures are clearly labelled.
`
);

writeRecord(
  'SIM_05_IT_SECURITY_APPROVAL.md',
  'SIM_05 — Simulated IT and Security Review',
  'TEST PERSON E — IT/Security Reviewer',
  'SIM-ITSEC-001',
  date,
  validity,
  `
## Storage security

Synthetic fixtures remain in the isolated simulation directory or a temporary external copy used for gate validation.

## Encryption in transit and at rest

Recommended for a real deployment; not configured in the simulation. No real data exists to encrypt.

## Access control

Synthetic role labels only; no real accounts, credentials or permissions. Least privilege is documented in SIM_04.

## Backup and restoration

Simulated backup is the temporary external copy. A restore check verifies that the same synthetic files can be copied and hashed again. No real backup system is used.

## Audit logging and integrity

The simulation records SHA-256 values for every generated image and validates them with the real manifest/gate. No real audit log is created.

## Incident response and external restrictions

Simulated incidents follow SIM_07. No real images are uploaded to an unapproved service. The real external-corpus policy is not weakened.
`
);

writeRecord(
  'SIM_06_RETENTION_DELETION_APPROVAL.md',
  'SIM_06 — Simulated Records and Retention Approval',
  'TEST PERSON F — Records and Retention Officer',
  'SIM-RET-001',
  date,
  validity,
  `
## Fictional test policy

This is a simulated 12-month retention policy for the synthetic records. It is not a real institutional rule and is not legal advice.

## Retention start and end

Start: completion of the synthetic validation activity. End: 12 months later, or earlier if the simulation is closed and the evidence has been reviewed. A different period would require a separate simulated approval.

## Withdrawal handling

Simulated withdrawal removes the affected synthetic images and labels. Aggregate synthetic results may remain only if they contain no participant-level data.

## Deletion evidence

A simulated deletion log records the synthetic file names, date and responsible role. No real personal data is deleted because none exists.

## Backup expiry and audit records

The temporary external copy is deleted after gate validation. Simulated audit records may be retained for the same fictional period without real personal data.
`
);

writeRecord(
  'SIM_07_INCIDENT_RESPONSE_APPROVAL.md',
  'SIM_07 — Simulated Incident Response Approval',
  'TEST PERSON C — Data Protection Reviewer with TEST PERSON E — IT/Security Reviewer',
  'SIM-INC-001',
  date,
  validity,
  `
## Incident categories

- accidental identifying content;
- wrong-location copy or upload;
- unauthorised access;
- lost/compromised storage;
- withdrawal handling failure;
- manifest/SHA-256 integrity failure;
- synthetic record used as real evidence.

## Immediate containment

Stop the simulation, remove the temporary copy, preserve non-personal logs and do not upload anything to an unapproved service.

## Custodian and escalation

Notify TEST PERSON D (custodian), then TEST PERSON C (privacy) and TEST PERSON E (IT/security). TEST PERSON H is consulted where adjudication independence is affected. All roles are fictional test labels.

## Incident log, assessment and remediation

Record the category, affected synthetic files, containment, root cause, remediation and closure. No real incident log or external notification is created.

## Closure

Close only after the synthetic cause is documented and the real collection release remains BLOCKED.
`
);

writeRecord(
  'SIM_08_LABELLER_DESIGNATION.md',
  'SIM_08 — Simulated Labeller and Adjudicator Designation',
  'TEST PERSON G — Labelling Supervisor',
  'SIM-LAB-001',
  date,
  validity,
  `
## Designations

- Labeller A: TEST PERSON G — Labelling Supervisor (synthetic).
- Labeller B: TEST PERSON J — Synthetic Labeller B (additional synthetic role).
- Third adjudicator: TEST PERSON H — Independent Adjudicator (synthetic).

## Independent review responsibilities

Labellers record answers separately and do not communicate during labelling. Where feasible they do not see the expected key or model output.

## Blind-labelling principle

The simulation treats the expected truth as unavailable to the labellers until adjudication. This is a test fixture, not a claim about a real labelling environment.

## Disagreement handling and adjudication record

A disagreement goes to TEST PERSON H, who is distinct from both labellers. The adjudication is recorded in the synthetic manifest truth and a simulated adjudication note.

## Separation of duties and conflict of interest

The project owner and release authority do not serve as labellers. Each synthetic role signs a simulated conflict-of-interest declaration. No real person is designated.
`
);

writeRecord(
  'SIM_09_PARTICIPANT_INFORMATION.md',
  'SIM_09 — Simulated Participant Information',
  'TEST PERSON B — Ethics Review Chair',
  'SIM-PINFO-001',
  date,
  validity,
  `
## Synthetic participant information

This is a test information sheet for fictional participants SYN-P01 to SYN-P05. It is not a usable consent form and must not be used with real people.

## Purpose

Explain a synthetic validation exercise for Zedu's answer-sheet workflow. No real examination, student record or personal data is involved.

## What participation would involve (simulation)

A synthetic participant code and generated answer-sheet patterns. No real photograph, name, roll number, face or signature is collected.

## Voluntary participation, refusal and withdrawal

Participation is simulated as voluntary. Refusal is permitted. Withdrawal can be simulated before collection, after synthetic data creation, or after aggregation; see SIM_11.

## Data use, storage and retention

Synthetic records remain in the isolated test area or a temporary external copy for gate validation. The fictional retention period is 12 months after completion.

## Contact and incident route

Synthetic custodian TEST PERSON D, with privacy/IT escalation through TEST PERSON C and TEST PERSON E. All roles are test labels.
`
);

writeRecord(
  'SIM_10_CONSENT_RECORDS_SYNTHETIC.md',
  'SIM_10 — Simulated Consent Records',
  'TEST PERSON B — Ethics Review Chair',
  'SIM-CONSENT-001',
  date,
  validity,
  `
## Critical notice

These are synthetic examples, not usable consent forms. They do not represent consent from any real person.

## Simulated participant outcomes

| Synthetic ID | Simulated outcome | Simulated note |
|---|---|---|
| SYN-P01 | CONSENTED — SIMULATION | Synthetic consent example |
| SYN-P02 | CONSENTED — SIMULATION | Synthetic consent example |
| SYN-P03 | REFUSED — SIMULATION | No synthetic images generated for this ID |
| SYN-P04 | CONSENTED — SIMULATION | Synthetic consent example |
| SYN-P05 | WITHDRAWN BEFORE COLLECTION — SIMULATION | No synthetic images generated after withdrawal |

## Consent content (simulated)

The simulated consent covers voluntary participation, the synthetic purpose, data minimisation, external test storage, the fictional retention period, withdrawal and the incident route.

## Signature field

SIMULATED CONSENT — NOT A REAL CONSENT RECORD. ${SIM_SIGNATURE}
`
);

writeRecord(
  'SIM_11_WITHDRAWAL_SIMULATION.md',
  'SIM_11 — Simulated Withdrawal Handling',
  'TEST PERSON C — Data Protection Reviewer',
  'SIM-WD-001',
  date,
  validity,
  `
## Scenario W1 — Refusal before collection

SYN-P03 refuses. No synthetic images or labels are generated for SYN-P03. The simulation records the refusal without retaining personal data.

## Scenario W2 — Withdrawal before synthetic data creation

A synthetic participant withdraws before generation. The participant is removed from the generation set and no files are created.

## Scenario W3 — Withdrawal after synthetic data creation

The synthetic custodian removes the affected synthetic images and manifest rows, records a non-personal deletion entry, and confirms the removal in the simulation log.

## Scenario W4 — Handling of already anonymised or aggregated test data

Aggregate synthetic results may remain if they contain no participant-level identifier. The simulation does not retain free-text notes, per-participant reports or small-cell results that could re-identify a synthetic participant.

## Expected result

The withdrawal scenarios complete with no real personal data and no change to the real collection release, which remains COLLECTION RELEASE: BLOCKED.
`
);

writeRecord(
  'SIM_12_FINAL_RELEASE_APPROVAL.md',
  'SIM_12 — Simulated Final Release Approval',
  'TEST PERSON I — Simulated Release Authority',
  'SIM-REL-001',
  date,
  validity,
  `
## Prerequisites reviewed

- SIM_01 institutional project approval.
- SIM_02 simulated ethics decision.
- SIM_03 privacy review.
- SIM_04 custody/access approval.
- SIM_05 IT/security approval.
- SIM_06 retention/deletion approval.
- SIM_07 incident response approval.
- SIM_08 labeller/adjudicator designation.
- SIM_09 to SIM_11 participant, consent and withdrawal simulation.
- SIM_13 simulated OD-01 to OD-13 decisions.

## Simulated decision

**${'SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY'}**

The simulation may generate its isolated synthetic corpus and run the synthetic manifest/gate/scoring validation.

## Mandatory real-world statement

**REAL COLLECTION RELEASE: BLOCKED**

This decision is not a real institutional approval, does not approve real participant recruitment, does not approve real photography and does not change the real OD register or the real collection release checklist.

## Simulated conditions

- All records remain marked with the synthetic notice.
- No real participant data or physical corpus is created.
- The real collection release remains COLLECTION RELEASE: BLOCKED.
`
);

const odRows = OD_DECISIONS.map((d) => `| ${d.id} | ${d.topic} | ${d.meaning} | ${d.role} | ${d.recommendation} | ${d.decision} | ${d.evidence} | ${d.date} | ${d.conditions} |`).join('\n');

writeRecord(
  'SIM_13_OWNER_DECISIONS_COMPLETED.md',
  'SIM_13 — Simulated OD-01 to OD-13 Decisions Completed',
  'TEST PERSON I — Simulated Release Authority',
  'SIM-OD-001',
  date,
  validity,
  `
## Scope

This record resolves the thirteen owner decisions inside the synthetic simulation only. The actual project register tests/corpus/P2.10_OWNER_DECISIONS.md must remain unchanged with all thirteen decisions OPEN.

## Simulated decisions

| ID | Topic | Original meaning (preserved) | Simulated approving role | Simulated recommendation | Simulated decision | Supporting synthetic record | Simulated approval date | Conditions |
|---|---|---|---|---|---|---|---|---|
${odRows}

## Mandatory status statement

- **Simulation OD status:** all thirteen decisions APPROVED — SIMULATION ONLY.
- **Actual project OD status:** all thirteen decisions remain OPEN.
- **Real collection release:** COLLECTION RELEASE: BLOCKED.
- **Simulation release:** SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY.

No simulated approval may be copied into the real register or treated as real institutional evidence.
`
);

console.log('Generated 13 synthetic governance records.');
