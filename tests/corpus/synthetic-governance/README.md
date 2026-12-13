# Synthetic Governance Simulation — Test Entity 001

> SYNTHETIC — NOT A REAL INSTITUTIONAL RECORD — NOT VALID FOR DATA COLLECTION

This directory contains the B3.6 synthetic Pakistani higher-education governance scenario. It is a software/workflow simulation only. It does not represent approval from any real university, ethics committee, data-protection authority, hospital or public body.

## Contents

- `SIM_01` to `SIM_13` — fictional institutional, ethics, privacy, custody, IT, retention, incident, labeller, consent, withdrawal, final-release and owner-decision records. Every record carries the synthetic notice.
- `od-data.mjs` — the simulated OD-01 to OD-13 data used by the simulation.
- `simulation.mjs` — the simulation harness, synthetic PNG/manifest generator, real-gate validation, scoring edge cases and recognition-to-scoring fixture.
- `simulate.mjs` — explicit test-only CLI entry point.
- `generate-records.mjs` — deterministic generator for the synthetic records.
- `synthetic-fingerprints.json` — independent SHA-256 registry of the 60 synthetic fixtures. The production gate rejects a match even if the manifest is relabelled `physical_validation`.
- `write-fingerprints.mjs` — maintenance script for the fingerprint registry.
- `corpus/` — generated synthetic fixtures and `manifest.csv` (40 core + 10 photocopy + 10 tilted).

## Safety rules

- The real `tests/corpus/P2.10_OWNER_DECISIONS.md` remains `OPEN` for all thirteen decisions.
- The real `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` remains `COLLECTION RELEASE: BLOCKED`.
- Synthetic records are never accepted as real governance evidence.
- The canonical synthetic corpus is inside this repository test area; the production gate rejects it as `CORPUS_DIR_INSIDE_REPO`. A temporary copy outside the repository is also rejected by the production gate as `CORPUS_EVIDENCE_CLASS_SYNTHETIC`; relabelling it `physical_validation` is caught by the synthetic fingerprint registry and the image marker. Only the synthetic runner, with `expectedEvidenceClass: synthetic_test`, accepts that copy. Temporary copies are removed afterwards.
- A fully re-encoded or upscaled synthetic image with all synthetic markers removed and a new SHA-256 cannot be distinguished automatically from a physical photograph. Human provenance verification is required; the automated gate does not prove physical origin.
- No real student data, photographs, names, roll numbers, faces, signatures or institutional approvals are used.

## Run

```powershell
node tests/corpus/synthetic-governance/simulate.mjs --scenario=all
node tests/synthetic-governance-selftest.js
```
