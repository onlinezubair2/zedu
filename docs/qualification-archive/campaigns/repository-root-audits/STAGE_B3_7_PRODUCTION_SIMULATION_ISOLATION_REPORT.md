# STAGE B3.7 - Production-versus-Simulation Evidence Isolation and Cross-Platform Verification

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.7 - critical safety correction
**Physical collection:** NOT AUTHORIZED
**Commit/push:** NOT AUTHORIZED
**Final classification:** `B3.7 PASS — PRODUCTION/SIMULATION ISOLATION AND CROSS-PLATFORM CONTROLS VERIFIED`

> This stage used synthetic fixtures and isolated unit tests only. No real photographs or personal data were collected or processed. The real OD-01 to OD-13 register remains OPEN and the real collection release remains `COLLECTION RELEASE: BLOCKED`.

---

## 1. Initial root-cause analysis

The B3.6 harness generated a synthetic corpus with the required 40 + 10 + 10 composition, a valid manifest and SHA-256 values. It copied that corpus to a temporary directory outside the repository and called the production `validateCorpus` function. Because `validateCorpus` checked only the repository-containment rule and the existing manifest contract, the external copy passed. The gate had no concept of how the evidence was produced, so a synthetic dataset could be accepted wherever it was stored outside the repository.

Root cause: evidence provenance was implicit. Location containment protected the repository boundary, but it did not distinguish `physical_validation` evidence from `synthetic_test` evidence. The B3.6 report's statement that the external synthetic copy passed was accurate for the code at that time; B3.7 corrects the defect without rewriting the B3.6 history.

---

## 2. Exact source files inspected and changed

Inspected:

- `tests/corpus/corpus-manifest.mjs` - production validation pathway.
- `tests/corpus/corpus-gate.mjs` - CLI measurement and read-time path resolution.
- `tests/corpus-gate-selftest.js` - production-gate regression fixtures.
- `tests/corpus/synthetic-governance/simulation.mjs` - synthetic runner.
- `tests/corpus/synthetic-governance/simulate.mjs` - explicit test-only entry point.
- `tests/synthetic-governance-selftest.js` - B3.6 simulation tests.
- `.github/workflows/p2-10-corpus-safety.yml` - CI and required-symlink mode.
- All 13 `SIM_01` to `SIM_13` records, the 60 synthetic PNG fixtures and `manifest.csv`.
- `STAGE_B3_6_SYNTHETIC_SIMULATION_REPORT.md`.
- `tests/corpus/P2.10_OWNER_DECISIONS.md` and `P2.10_COLLECTION_RELEASE_CHECKLIST.md`.

Changed:

- `tests/corpus/corpus-manifest.mjs` - evidence-class constants, required `evidenceClass` manifest column, expected-class parameter, classification errors and stats.
- `tests/corpus-gate-selftest.js` - physical-validation classification on the isolated production-gate unit fixtures.
- `tests/corpus/synthetic-governance/simulation.mjs` - synthetic generator now writes `evidenceClass`; gate results now separate production-external rejection from synthetic-external acceptance; negative manifest cases use synthetic expected class.
- `tests/corpus/synthetic-governance/simulate.mjs` - CLI reports production rejection and synthetic acceptance separately and fails if either is wrong.
- `tests/synthetic-governance-selftest.js` - updated gate expectations for the new isolation.
- `tests/evidence-class-selftest.js` - new focused B3.7 suite.
- `tests/corpus/P2.10_PROCEDURE.md`, `P2.10_COLLECTION_READINESS.md`, `P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`, `P2.10_COLLECTION_RELEASE_CHECKLIST.md` - evidence-class documentation.
- `tests/corpus/synthetic-governance/README.md` - corrected the external-copy description.
- `.github/workflows/p2-10-corpus-safety.yml` - added the B3.6/B3.7 test paths.
- `README.md`, `PROGRESS.md`, `Work_Log.md`, `docs/CHECKS.md` - current stage/status/count reconciliation.
- `STAGE_B3_7_PRODUCTION_SIMULATION_ISOLATION_REPORT.md` - this report.

No recognition or scoring algorithm, acceptance threshold, corpus composition or physical-validation protocol was changed.

---

## 3. Evidence-classification design

The manifest now has a required `evidenceClass` column. Allowed values:

- `physical_validation` - evidence intended for the production physical-validation gate.
- `synthetic_test` - evidence produced by the isolated synthetic simulation.

`validateCorpus` now accepts an `expectedEvidenceClass` parameter. It defaults to `physical_validation`; the production CLI uses the default. The synthetic runner calls it with `synthetic_test`. The classification is checked per row, after the existing repository-containment and manifest/realpath controls.

Distinct error codes:

| Code | Meaning |
|---|---|
| `CORPUS_EVIDENCE_CLASS_MISSING` | The manifest has no `evidenceClass` column, or a row's value is blank. |
| `CORPUS_EVIDENCE_CLASS_INVALID` | The value is not `physical_validation` or `synthetic_test`. |
| `CORPUS_EVIDENCE_CLASS_SYNTHETIC` | A synthetic_test dataset was offered to the production physical-validation gate. |
| `CORPUS_EVIDENCE_CLASS_PHYSICAL` | A physical_validation dataset was offered to the synthetic runner. |
| `EVIDENCE_CLASS_UNSUPPORTED` | A caller supplied an invalid expected evidence class to the validator. |

A directory name, a filesystem location, a synthetic governance record or a synthetic approval cannot substitute for the manifest classification. The production gate rejects synthetic evidence regardless of location. The existing repository-containment, realpath, symlink, SHA-256, truth, coverage, copier and labelling checks remain in force.

---

## 4. Production-gate behavior for all scenarios

| Scenario | Production result |
|---|---|
| Canonical synthetic corpus inside the repository | Rejected with `CORPUS_DIR_INSIDE_REPO` |
| Byte-for-byte external synthetic copy | Rejected with `CORPUS_EVIDENCE_CLASS_SYNTHETIC` |
| Synthetic corpus with a renamed directory | Rejected with `CORPUS_EVIDENCE_CLASS_SYNTHETIC` |
| Missing `evidenceClass` column | Rejected with `CORPUS_EVIDENCE_CLASS_MISSING` |
| Blank `evidenceClass` values | Rejected with `CORPUS_EVIDENCE_CLASS_MISSING` |
| Malformed/unknown classification | Rejected with `CORPUS_EVIDENCE_CLASS_INVALID` |
| Isolated `physical_validation` unit fixture, all other requirements valid | Accepted |
| Synthetic governance records added to a synthetic corpus | Still rejected with `CORPUS_EVIDENCE_CLASS_SYNTHETIC` |
| Governance records without a manifest | Rejected with `MANIFEST_MISSING` |

The production gate does not read synthetic approval records as evidence. The manifest classification and the existing technical contract are the only acceptance path.

---

## 5. Synthetic-runner behavior for all scenarios

| Scenario | Synthetic runner result |
|---|---|
| External synthetic corpus with `synthetic_test` | Accepted |
| External physical-classified corpus offered to synthetic runner | Rejected with `CORPUS_EVIDENCE_CLASS_PHYSICAL` |
| Complete simulated approval scenario | `SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY` |
| Missing ethics/privacy/custodian/retention/incident/labeller/final-release records | `SIMULATION RELEASE: BLOCKED` |
| Expired simulated approvals | `SIMULATION RELEASE: BLOCKED` |
| Conflicting conditions | `SIMULATION RELEASE: BLOCKED` |
| Invalid/unrecognised evidence | `SIMULATION RELEASE: BLOCKED` |
| Synthetic evidence offered to the real gate | Blocked; real governance unchanged |
| All B3.6 positive/negative simulation scenarios | Still behave as recorded in B3.6 |

The synthetic runner never writes to the real OD register or release checklist and never changes the real collection release.

---

## 6. Regression test results and assertion counts

### Windows (B3.7 direct)

| Check | Command | Exit | Result |
|---|---|---:|---|
| Evidence-class suite | `node tests/evidence-class-selftest.js` | 0 | **48 assertions passed** |
| Synthetic governance suite | `node tests/synthetic-governance-selftest.js` | 0 | **147 assertions passed**; synthetic symlink case skipped on Windows |
| Corpus gate suite | `node tests/corpus-gate-selftest.js` | 0 | **217 assertions passed**; five symlink tests skipped by the OS |
| Full self-test suite | `npm test` | 0 | **87 suites / 4,645 assertions**, 0 failures |
| Lint | `npm run lint` | 0 | 0 errors, 0 warnings |
| Module checks | `npm run check` | 0 | 131 modules; 7 bare imports; 7 runtime dependencies |
| Build | `npm run build` | 0 | Green; 520 modules; 64 SW files, ~3,045 KB |
| Diff check | `git diff --check` | 0 | PASS; CRLF warnings only |

### Linux (B3.7 direct)

Environment:

- Ubuntu 24.04.3 LTS (Noble Numbat), WSL1.
- Kernel `4.4.0-26100-Microsoft`, x86_64.
- Node.js v22.14.0.
- Tests run from a Linux-filesystem copy at `/root/zedu`.

| Check | Command | Exit | Result |
|---|---|---:|---|
| Required corpus/symlink suite | `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js` | 0 | **231 assertions passed**; all five `SYMLINK PASS` lines |
| Evidence-class suite | `node tests/evidence-class-selftest.js` | 0 | **48 assertions passed** |
| Synthetic governance suite | `node tests/synthetic-governance-selftest.js` | 0 | **148 assertions passed**; synthetic symlink negative case executed |
| Simulation CLI | `node tests/corpus/synthetic-governance/simulate.mjs --scenario=all` | 0 | Production external rejection, synthetic external acceptance, symlink escape `CORPUS_FILE_PATH`, real release blocked |

The full `npm test` suite was executed on Windows. The Linux focused suites covered the symlink, evidence-class and synthetic-governance paths; no full Linux suite was required or claimed.

---

## 7. Linux symlink test evidence

The five previously skipped symlink tests were executed on the Linux environment with `ZEDU_REQUIRE_SYMLINK_TESTS=1`:

1. `SYMLINK PASS: symlink inside corpus pointing outside is rejected`
2. `SYMLINK PASS: symlink inside corpus pointing into the repository is rejected`
3. `SYMLINK PASS: symlink inside corpus pointing inside the corpus is allowed`
4. `SYMLINK PASS: dangling symlink is rejected safely`
5. `SYMLINK PASS: manifest symlink pointing outside is rejected`

The suite also executed the read-time re-resolution/TOCTOU regression and the manifest real-path containment checks. The synthetic suite's symlink negative case executed on Linux and reported `CORPUS_FILE_PATH`. A skipped test was not counted as passed.

---

## 8. CI results

`.github/workflows/p2-10-corpus-safety.yml` statically includes:

- `ubuntu-latest`, Node 20, `npm ci`.
- `ZEDU_REQUIRE_SYMLINK_TESTS=1`.
- The required corpus self-test with `set -o pipefail`.
- A five-line `SYMLINK PASS` confirmation step.
- Full `npm test`, lint, module checks and build.
- The B3.6/B3.7 test paths in its push/PR filters.

No new GitHub Actions run was triggered because this stage prohibits commit/push. The last recorded run, `49128968387` on commit `5861aff`, predates B3.6/B3.7 and is not presented as verification of this stage. The B3.7 Linux evidence was produced directly in the temporary WSL1 environment above.

---

## 9. `git diff --check` result

`git diff --check` exited 0 with CRLF conversion warnings only. No whitespace errors were introduced.

---

## 10. Skipped tests and unresolved limitations

- Windows cannot create file symlinks (`EPERM`), so the Windows symlink tests were skipped. All five symlink tests were executed on Linux and passed.
- The synthetic corpus images are deterministic patterns, not realistic camera/paper/printer fixtures; they validate classification, manifest, SHA-256, composition and path rules, not real OMR image quality.
- The recognition-to-scoring exercise uses the shared geometry and a synthetic image; it is not physical validation.
- The evidence-class mechanism rejects declared `synthetic_test` evidence. It is not a cryptographic proof of the physical origin of a manifest that deliberately falsifies its own classification; such a falsification would be a governance/integrity incident. The manifest classification is now the explicit contract and all normal synthetic paths fail closed.
- The full Linux project suite was not run; Windows full suite and Linux focused suites were run. No skipped test is reported as passed.

---

## 11. Actual OD states and collection release unchanged

- Actual `tests/corpus/P2.10_OWNER_DECISIONS.md`: **13 OPEN, 0 APPROVED**.
- Actual `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md`: **`COLLECTION RELEASE: BLOCKED`**.
- The simulation read and hashed the real register/checklist before and after; both were unchanged.
- The simulation's `SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY` is not a real approval and does not change collection status.
- P2.10 physical validation, P3.5 and M3 remain incomplete/blocked.

---

## 12. No real data and no commit/push

No real photographs, participants, names, roll numbers, faces, signatures, consent records or institutional approvals were collected, created or processed. The synthetic fixtures are generated patterns and test records only.

No commit, push, merge, rebase, reset, clean, checkout or stash was performed. Pre-existing untracked user material was preserved.

---

## Final classification

`B3.7 PASS — PRODUCTION/SIMULATION ISOLATION AND CROSS-PLATFORM CONTROLS VERIFIED`

This PASS means the production/simulation evidence separation is implemented and tested, and all five symlink tests executed successfully on Linux. It does not mean real institutional approval exists, real data was collected, P2.10 physical validation is complete, or P3.5/M3 are released. Real collection remains `COLLECTION RELEASE: BLOCKED`.
