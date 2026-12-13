# STAGE B3.8 - Adversarial Audit of Evidence Integrity and Production Gate

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.8 - adversarial evidence-integrity audit and corrective hardening
**Physical collection:** NOT AUTHORIZED
**Commit/push:** NOT AUTHORIZED
**Final classification:** `B3.8 CONDITIONAL — CORE ISOLATION VERIFIED; SOME PROVENANCE LIMITATIONS REMAIN`

> This stage used synthetic fixtures and isolated unit tests only. No real photographs, participants or personal data were collected or processed. The real OD-01 to OD-13 register remains OPEN and the real collection release remains `COLLECTION RELEASE: BLOCKED`.

---

## 1. Initial root-cause analysis

B3.7 added a required `evidenceClass` manifest column. The production `validateCorpus` path required `physical_validation`; the synthetic runner required `synthetic_test`. This closed the simple external-copy bypass, but the field itself is caller-editable. An adversary who changes `evidenceClass` to `physical_validation` could present the B3.6 synthetic images as physical evidence if no independent check compared the declared class with the actual fixture content.

B3.8 confirmed that weakness and added independent, layered controls. It also tested the limits of those controls. The report does not treat a manifest label, a SHA-256 value or any software check as proof that a photograph came from a real physical instrument.

---

## 2. Exact source files inspected and changed

Inspected:

- `tests/corpus/corpus-manifest.mjs` - production validation.
- `tests/corpus/corpus-gate.mjs` - CLI and measurement path.
- `tests/corpus-gate-selftest.js` - production-gate fixtures.
- `tests/corpus/synthetic-governance/simulation.mjs` and `simulate.mjs` - synthetic runner.
- `tests/synthetic-governance-selftest.js` - B3.6 scenarios.
- `tests/evidence-class-selftest.js` - B3.7 classification scenarios.
- `.github/workflows/p2-10-corpus-safety.yml` - CI and required-symlink mode.
- All 13 synthetic governance records, 60 synthetic PNGs, `manifest.csv`, and the B3.6/B3.7 reports.

Changed:

- `tests/corpus/corpus-manifest.mjs` - independent synthetic fingerprint registry loading; synthetic image marker detection; physical image dimension floor; synthetic governance-record detection; mixed-class rejection; new error codes; image-dimension parser.
- `tests/corpus-gate-selftest.js` - physical unit fixtures changed to 512 x 512 generated PNGs so the production path exercises valid dimensions and no synthetic marker.
- `tests/corpus/synthetic-governance/simulation.mjs` - generator supports image dimensions and marker omission for isolated physical-classification unit fixtures.
- `tests/evidence-class-selftest.js` - physical-classification unit fixtures are 512 x 512 without synthetic markers.
- `tests/adversarial-evidence-selftest.js` - new B3.8 adversarial suite.
- `tests/corpus/synthetic-governance/synthetic-fingerprints.json` - independent registry of the 60 synthetic fixture SHA-256 values.
- `tests/corpus/synthetic-governance/write-fingerprints.mjs` - registry maintenance script.
- `tests/corpus/synthetic-governance/README.md`, `tests/corpus/P2.10_PROCEDURE.md`, `P2.10_COLLECTION_READINESS.md`, `P2.10_GOVERNANCE_APPROVAL_PACKAGE.md` - control and limitation documentation.
- `.github/workflows/p2-10-corpus-safety.yml` - B3.8 test path.
- `README.md`, `PROGRESS.md`, `Work_Log.md`, `docs/CHECKS.md` - current status and counts.
- `STAGE_B3_8_ADVERSARIAL_EVIDENCE_INTEGRITY_REPORT.md` - this report.

No recognition or scoring algorithm, acceptance threshold, corpus composition or physical protocol was changed.

---

## 3. Evidence-classification design and acceptance contract

### Automated controls

1. **Required `evidenceClass`**: production expects `physical_validation`; the synthetic runner expects `synthetic_test`. Missing, blank, malformed, mixed or wrong-class values fail closed with distinct `CORPUS_EVIDENCE_CLASS_*` codes.
2. **Independent synthetic fingerprint registry**: `synthetic-fingerprints.json` contains the SHA-256 of all 60 known B3.6/B3.8 synthetic fixtures. The production gate rejects any image whose hash matches, even if the manifest is relabelled or moved.
3. **Synthetic image marker**: the gate rejects any physical-classified image containing `SYNTHETIC - NOT A REAL INSTITUTIONAL RECORD - NOT VALID FOR DATA COLLECTION`.
4. **Physical dimension floor**: physical-classified images must be at least 256 x 256. This rejects the 64 x 64 synthetic fixtures even if their markers and known hashes are removed.
5. **Synthetic governance records**: `SIM_*.md` files in the corpus directory are rejected as `CORPUS_SYNTHETIC_GOVERNANCE_RECORD`; synthetic approvals are not physical evidence.
6. **Mixed-origin rejection**: a dataset mixing `physical_validation` and `synthetic_test` rows is rejected with `CORPUS_EVIDENCE_CLASS_MIXED`; synthetic images mixed into a physical dataset are rejected by fingerprint/marker/dimension checks.
7. Existing realpath/symlink, repository-containment, manifest, truth, coverage, copier, SHA-256 and labelling checks remain in force.

### Error codes

| Code | Meaning |
|---|---|
| `CORPUS_EVIDENCE_CLASS_MISSING` | Missing/blank evidence classification |
| `CORPUS_EVIDENCE_CLASS_INVALID` | Unknown classification value |
| `CORPUS_EVIDENCE_CLASS_SYNTHETIC` | Synthetic classification offered to production |
| `CORPUS_EVIDENCE_CLASS_PHYSICAL` | Physical classification offered to the synthetic runner |
| `CORPUS_EVIDENCE_CLASS_MIXED` | Dataset mixes evidence classes |
| `CORPUS_SYNTHETIC_REGISTRY_UNAVAILABLE` | The independent fingerprint registry is missing/invalid |
| `CORPUS_SYNTHETIC_FIXTURE` | Image hash matches a known synthetic fixture |
| `CORPUS_SYNTHETIC_MARKER` | Image contains the synthetic marker |
| `CORPUS_IMAGE_DIMENSIONS_INVALID` | Physical image dimensions cannot be parsed |
| `CORPUS_IMAGE_TOO_SMALL` | Physical image is below the 256 x 256 floor |
| `CORPUS_SYNTHETIC_GOVERNANCE_RECORD` | Synthetic governance/approval file is in the corpus directory |

### Production evidence acceptance contract

**Software can establish automatically:**

- manifest structure, required fields, truth tokens, participant/coverage counts and copier rule;
- file presence, image type, SHA-256 integrity, duplicate detection and manifest hash;
- real-path containment and symlink safety;
- declared evidence class consistency;
- known synthetic fixture fingerprints, synthetic markers, synthetic governance records, physical dimension floor and mixed-class rejection.

**Software cannot establish and must not claim:**

- that an image was actually produced by a real camera, printer, paper stock or physical sheet;
- participant consent or institutional/ethics approval;
- labeller or adjudicator identity/independence in the real world;
- actual P2.10 acceptance or release readiness.

`physical_validation` is a declaration, not proof. A fully re-encoded or upscaled synthetic image with all markers removed and a new SHA-256 can pass the automated checks if it also satisfies dimensions and metadata. Human/institutional provenance verification is mandatory before any physical-validation acceptance. The automated gate must never be represented as proof of physical origin.

---

## 4. Production-gate behavior for all scenarios

| Adversarial scenario | Result | Error/evidence |
|---|---|---|
| 1. Change only `evidenceClass` to physical | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE`, `CORPUS_SYNTHETIC_MARKER` |
| 2. Change class and rename dataset directory | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 3. External copy with class changed | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 4. Remove/alter synthetic labels | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 5. Change participant IDs, retain images | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 6. Rename PNGs, update manifest paths | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 7. Modify manifest metadata, retain image bytes | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 8a. Alter image bytes, marker remains | **Rejected** | `CORPUS_SYNTHETIC_MARKER`, `CORPUS_IMAGE_TOO_SMALL` |
| 8b. Strip marker but keep 64 x 64 | **Rejected** | `CORPUS_IMAGE_TOO_SMALL` |
| 8c. Fully re-encode/upscale, strip all markers, new hash | **Accepted by automated checks** | Documented residual limitation; human provenance required |
| 9. Synthetic governance records in corpus | **Rejected** | `CORPUS_SYNTHETIC_GOVERNANCE_RECORD` |
| 10. Synthetic images + new physical manifest | **Rejected** | `CORPUS_SYNTHETIC_FIXTURE` |
| 11. Mixed synthetic/physical classes or images | **Rejected** | `CORPUS_EVIDENCE_CLASS_MIXED`, `CORPUS_EVIDENCE_CLASS_SYNTHETIC`, `CORPUS_SYNTHETIC_FIXTURE` |
| 12. Synthetic approvals as real governance | **No effect** | Real OD/release unchanged; synthetic governance record rejected in corpus |
| Isolated 512 x 512 physical-classification unit fixture | **Accepted** | Only after all existing contract checks pass; not physical evidence |

The accepted 8c case is the reason this stage is **CONDITIONAL**, not PASS. It is an inherent limit of content inspection without a trusted capture signature or human provenance review.

---

## 5. Synthetic-runner behavior for all scenarios

- Accepts an external `synthetic_test` corpus.
- Rejects `physical_validation` with `CORPUS_EVIDENCE_CLASS_PHYSICAL`.
- Continues to approve the complete simulated governance scenario only as `SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY`.
- Continues to block missing, expired, conflicting, invalid and external-evidence scenarios.
- Never writes to the real OD register or release checklist.
- Never changes the real collection release.

The B3.6 synthetic suite passed all its positive/negative scenarios.

---

## 6. Regression test results and assertion counts

### Windows

| Check | Command | Exit | Result |
|---|---|---:|---|
| Adversarial evidence integrity | `node tests/adversarial-evidence-selftest.js` | 0 | **58 assertions passed**; 8c limitation logged |
| B3.7 evidence classification | `node tests/evidence-class-selftest.js` | 0 | **48 assertions passed** |
| B3.6 synthetic simulation | `node tests/synthetic-governance-selftest.js` | 0 | **147 assertions passed**; synthetic symlink case skipped on Windows |
| Corpus gate | `node tests/corpus-gate-selftest.js` | 0 | **218 assertions passed**; five symlink tests skipped by the OS |
| Full project suite | `npm test` | 0 | **88 suites / 4,704 assertions**, 0 failures |
| Lint | `npm run lint` | 0 | 0 errors, 0 warnings |
| Module checks | `npm run check` | 0 | 131 modules; 7 bare imports; 7 runtime dependencies |
| Build | `npm run build` | 0 | Green; 520 modules; 64 SW files, ~3,045 KB |
| Diff check | `git diff --check` | 0 | PASS; CRLF warnings only |

### Linux evidence

B3.7 executed the required suite on Ubuntu 24.04.3 WSL1 (kernel `4.4.0-26100-Microsoft`, x86_64, Node v22.14.0), not native Linux:

- `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js`: **231 assertions**, all five `SYMLINK PASS` lines.
- `node tests/evidence-class-selftest.js`: **48 assertions**.
- `node tests/synthetic-governance-selftest.js`: **148 assertions**, including the synthetic symlink negative case.
- Simulation CLI: production external synthetic copy rejected with `CORPUS_EVIDENCE_CLASS_SYNTHETIC`; synthetic external copy accepted; symlink escape `CORPUS_FILE_PATH`; real release blocked.

B3.8 did not re-run Linux. The B3.8 controls are cross-platform JavaScript, but the Linux evidence above predates the B3.8 fingerprint/marker/dimension additions. This is recorded as a limitation, not a passed B3.8 Linux run.

---

## 7. Linux symlink test evidence

The five B3.7 Linux tests are the current cross-platform symlink evidence:

1. symlink inside corpus pointing outside — rejected.
2. symlink inside corpus pointing into the repository — rejected.
3. symlink inside corpus pointing inside the corpus — allowed.
4. dangling symlink — rejected safely.
5. manifest symlink pointing outside — rejected.

They were executed under WSL1 Ubuntu 24.04.3, not native Linux. The environment detail is material and is not described as native Linux. No skipped symlink test is reported as passed.

---

## 8. CI results

The workflow `.github/workflows/p2-10-corpus-safety.yml` is configured for `ubuntu-latest`, Node 20, `npm ci`, `ZEDU_REQUIRE_SYMLINK_TESTS=1`, a five-line `SYMLINK PASS` confirmation, full tests, lint, module checks and build. The B3.8 test path was added.

No new GitHub Actions run was triggered because B3.8 prohibits commit/push. The last run `49128968387` predates B3.6-B3.8 and is not claimed as B3.8 CI evidence. A reproducible native Linux GitHub Actions execution remains outstanding.

---

## 9. `git diff --check` result

`git diff --check` exited 0 with CRLF conversion warnings only.

---

## 10. Skipped tests and unresolved limitations

- Windows cannot create file symlinks (`EPERM`); the five symlink tests are skipped on Windows and were last executed on Linux under WSL1 in B3.7.
- B3.8 did not re-execute Linux. The new fingerprint/marker/dimension controls are not yet Linux-executed.
- A fully re-encoded/upscaled synthetic image with all synthetic markers removed and a new SHA-256 can pass the automated physical gate if it meets the dimensions and metadata. Software cannot distinguish it from a physical photograph. Human/institutional provenance verification is mandatory. An attacker who falsely attests provenance is a governance/fraud issue, not a software-detectable one.
- The fingerprint registry and gate source are repository files. A person with repository write access could alter both. This is a supply-chain/repository-integrity limitation. Independent review of the repository changes and CI execution is required.
- SHA-256 proves byte integrity, not physical origin. The dimension floor is a heuristic, not proof.
- The 512 x 512 physical-classification unit fixture is an isolated test fixture, not physical evidence.
- No full Linux suite was run; Windows full suite and Linux focused suites are reported separately.

---

## 11. Actual OD states and collection release unchanged

- Actual `tests/corpus/P2.10_OWNER_DECISIONS.md`: **13 OPEN, 0 APPROVED**.
- Actual `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md`: **`COLLECTION RELEASE: BLOCKED`**.
- Real governance files were hashed before and after the simulation and remained unchanged.
- `SIMULATION RELEASE: APPROVED — SYNTHETIC TEST ONLY` is not a real approval.
- P2.10 physical validation, P3.5 and M3 remain incomplete/blocked.

---

## 12. No real data and no commit/push

No real photographs, participants, names, roll numbers, faces, signatures, consent records or institutional approvals were collected, created or processed. All fixtures are synthetic.

No commit, push, merge, rebase, reset, clean, checkout or stash was performed. Pre-existing untracked user material was preserved.

---

## Final classification

`B3.8 CONDITIONAL — CORE ISOLATION VERIFIED; SOME PROVENANCE LIMITATIONS REMAIN`

All practical relabelling, renaming, copying, metadata, image-marker, known-fixture, synthetic-governance-record and mixed-class tampering tests are rejected. A fully re-encoded/upscaled synthetic image with all markers stripped and a new hash remains indistinguishable to the automated gate; physical provenance must be verified by a human/institutional process. The gate does not prove physical origin, and no synthetic evidence may be represented as completed physical validation.
