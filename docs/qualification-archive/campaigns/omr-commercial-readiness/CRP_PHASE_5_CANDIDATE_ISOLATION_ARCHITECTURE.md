# ZEDU-OMR-CRP-01 — Phase 5 Candidate Isolation Architecture

**Status:** proposed architecture only; candidate workspace not created and algorithm not implemented.  
**No duration metric is used.**

## 1. Proposed workspace
`D:\REA cloned apps\spikes\omr-candidate-workspace\`

This is a sibling workspace, not part of production source and not part of historical campaign evidence. Creation requires the Phase 5 owner authorization.

## 2. Production boundary
- Production source is an **immutable reference** at a recorded revision/hash (`e586b7d…` or a later authorized revision).
- Candidate code may apply only in the candidate workspace.
- No edits to `src/`, `package.json`, lockfiles, thresholds, bands, geometry, templates, dependencies or Firebase configuration.
- The production pipeline is never modified; candidate wrappers may call production pure functions read-only for comparison and production-path testing.
- Candidate results are never written into historical campaign directories.

## 3. Candidate workspace layout (proposed)
```text
omr-candidate-workspace/
  README.md
  candidate-manifest.json
  candidates/
    <candidateId>/
      config.json
      candidate.mjs
      notes.md
  harness/
    evaluate.mjs
    verify_truth.mjs
    compare.mjs
  runs/
    <runId>/
      run.json
      metrics.json
      failures.csv
      logs/
  references/
    production-source-hashes.json
    synthetic-manifest.json
```
No real student/physical data is stored here.

## 4. Identity and provenance
Every candidate run records:
- candidate ID, candidate source hash, config hash;
- production reference revision/hash;
- synthetic corpus/manifest version/hash;
- partition and base-sheet IDs;
- transformation profile/parameters;
- ground-truth version/hash;
- command, exit status and output hashes;
- evidence class `synthetic_diagnostic` (or `synthetic_validation` only when independently partitioned and authorized).

## 5. Isolation rules
- No holdout access; no physical corpus; no production observation for tuning.
- No hidden dependence on global state, environment or mutable files.
- Configuration is explicit and versioned; defaults are documented.
- Outputs are written only under the candidate `runs/` directory.
- Historical campaign reports, batches and forensic runs are read-only and never imported as candidate outputs.
- No candidate result is promoted to production or used for a commercial-readiness claim.

## 6. Entry points
- `evaluate.mjs`: runs a frozen candidate over an authorized synthetic development/validation set.
- `verify_truth.mjs`: validates truth/manifest hashes and base-sheet lineage.
- `compare.mjs`: applies the Phase 4 metric contract to candidate runs; no holdout.
- A later production-path integration wrapper is separate and not authorized until OD-10/OD-17 are settled.

## 7. Result distinction
Candidate results are distinguished by:
`evidenceClass=synthetic_diagnostic|synthetic_validation`, `candidateId`, `runId`, `partitionId`, `productionReferenceSha256`.
They are not merged with historical `HISTORICAL_EVIDENCE`, production observations or physical validation.

## 8. Prohibited
- Production edits, threshold/band/geometry changes, dependency installation, Firebase changes.
- Corpus/holdout creation or access, physical data, `Worked exam files/`.
- Campaign start/resume, runner modification, commit/push/deploy/tag/release.
- Using historical campaign scores as acceptance evidence.

## 9. Rollback
Deleting or archiving the candidate workspace must leave production and all historical evidence unchanged. Candidate failures are preserved under `runs/`.
