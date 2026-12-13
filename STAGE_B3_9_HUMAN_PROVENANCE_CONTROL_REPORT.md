# STAGE B3.9 - Human Provenance Verification and Physical-Validation Acceptance Boundary

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.9 - human provenance control and physical-acceptance boundary
**Physical collection:** NOT AUTHORIZED
**Commit/push:** NOT AUTHORIZED
**Final classification:** `B3.9 PASS — HUMAN PROVENANCE CONTROL ENFORCED; PHYSICAL ACCEPTANCE REMAINS AUTHORIZATION-GATED`

> This stage used synthetic fixtures and isolated tests only. No real photographs, participants or personal data were collected or processed. The real OD-01 to OD-13 register remains OPEN and the real collection release remains `COLLECTION RELEASE: BLOCKED`.

---

## 1. Objective and outcome

B3.8 established that automated checks cannot identify every transformed synthetic image. B3.9 adds an explicit human provenance-review boundary and a seven-state acceptance chain so that a technical preflight pass can never, by itself, produce physical-validation acceptance.

The control is implemented in:

- `tests/corpus/human-provenance.mjs` - state machine, exact-hash review validation, institutional gate and trust-boundary logic.
- `tests/corpus/verify-provenance.mjs` - production verifier CLI. It exits 0 only for `PHYSICAL_VALIDATION_ACCEPTED` and exits 1 for every other state.
- `tests/human-provenance-selftest.js` - 68 executable assertions.
- P2.10 procedure, readiness, governance-package and checklist updates.

The current real governance state is OPEN/BLOCKED, so the production CLI cannot reach physical acceptance.

---

## 2. Validation states

The software exposes exactly these states:

| State | Meaning |
|---|---|
| `TECHNICAL_PREFLIGHT_FAILED` | Corpus validation, synthetic detection, path safety or manifest contract failed. |
| `TECHNICAL_PREFLIGHT_PASSED` | Software checks passed; this is not physical validation. |
| `PROVENANCE_REVIEW_PENDING` | No human provenance review exists. |
| `PROVENANCE_REVIEW_REJECTED` | Review is missing a required element, self-reviewed, expired, wrong-hash, rejected or synthetic/test-only. |
| `PROVENANCE_REVIEW_ACCEPTED` | An independent review is structurally valid and hash-bound; in synthetic/test scope this is the terminal state. |
| `INSTITUTIONAL_APPROVAL_PENDING` | Technical and provenance review passed, but real OD/release authorization is absent or not accepted. |
| `PHYSICAL_VALIDATION_ACCEPTED` | Technical preflight, independent human provenance review and real institutional authorization all passed. |

The state machine never transitions directly from `TECHNICAL_PREFLIGHT_PASSED` to `PHYSICAL_VALIDATION_ACCEPTED`. A synthetic or test-review path cannot produce the final state.

---

## 3. Human provenance review record

The review record is JSON and contains, at minimum:

- `recordType: human_provenance_review`, `recordVersion`, `reviewId`;
- `reviewScope` (`production` or `synthetic_test`) and `evidenceClass`;
- `datasetIdentifier`;
- `manifestSha256`;
- `datasetFingerprint`;
- `imageInventory` with every `file` and image `sha256`;
- `reviewer` (`id`, `role`, `institution`, `independent`);
- `datasetCreatorId` for self-review detection;
- `reviewDate` and `expiresAt`;
- `evidenceSource`;
- `captureCustodyEvidence`;
- `deviceInstrument`;
- `printingCopying`;
- `inspectedUnderlyingEvidence`;
- `outcome` (`accepted` or `rejected`) and `reason`;
- `auditHistory`;
- synthetic test records additionally carry `testRecord` / `syntheticNotice` and are rejected in production.

The manifest SHA-256, dataset fingerprint and full image inventory must match the actual dataset exactly. Any manifest metadata change or image-byte change invalidates the review and requires a new review.

---

## 4. Trust boundary and production acceptance contract

### Machine-verified

- Manifest and image hashes, dataset fingerprint and image inventory.
- Review record structure, required fields, dates, expiry, outcome and audit history.
- Declared reviewer independence from the declared dataset creator.
- Evidence-source, capture/custody, device/instrument and printing/copying fields are present.
- The reviewer confirmed inspection of the underlying evidence.
- Real OD register has no OPEN decisions and is approved/not-applicable; the release checklist contains the institutional release authorization marker `COLLECTION RELEASE: APPROVED — INSTITUTIONAL AUTHORIZATION RECORDED` and no BLOCKED marker.
- Synthetic fixture fingerprints, synthetic markers, dimension floor, synthetic governance records and mixed-class rejection from B3.8.
- Repository containment, realpath/symlink safety and the complete corpus contract.

### Requires human verification

- That the reviewer is genuinely the named person.
- That the reviewer actually inspected the underlying evidence.
- That the capture/custody and device/instrument descriptions are truthful.
- That the evidence source is authentic.
- That the reviewer is independent in reality, not merely declared independent.

### Requires institutional authorization

- That the institution recognized the reviewer and their role.
- That OD-01 to OD-13 were genuinely approved through the institution's authorized process.
- That the release checklist/authorization is genuine.
- That physical collection is authorized.
- That P2.10 physical validation is accepted.

The software validates record structure and hash consistency. It cannot authenticate a person, signature, institution, capture history or physical origin. No cryptographic signature scheme was introduced: there is no independently verified institutional trust anchor, and a self-generated key would not be institutional authentication.

---

## 5. Fail-closed production behavior

`verify-provenance.mjs` enforces:

- missing review -> `PROVENANCE_REVIEW_PENDING`;
- rejected, self-reviewed, expired, synthetic, test-record or wrong-hash review -> `PROVENANCE_REVIEW_REJECTED`;
- technical preflight failure -> `TECHNICAL_PREFLIGHT_FAILED`;
- accepted review but real institutional gate not approved -> `INSTITUTIONAL_APPROVAL_PENDING`;
- only a production-scope, non-test review with the real institutional gate approved -> `PHYSICAL_VALIDATION_ACCEPTED`.

The CLI exits 0 only for `PHYSICAL_VALIDATION_ACCEPTED`. The real OD register is OPEN and the checklist is BLOCKED, so the current CLI result is `INSTITUTIONAL_APPROVAL_PENDING` or rejection, never physical acceptance. The CLI never writes to the real register or release checklist.

The existing evidence-class, synthetic-fingerprint, synthetic-marker, dimension, synthetic-governance-record, mixed-origin, realpath and symlink protections remain in force.

---

## 6. Image-dimension rule audit

The 256 x 256 physical minimum is retained as a **tamper-detection floor**, not proof of physical origin and not a recognition threshold.

- The project's A4/300 dpi EVB-S25 target is 2480 x 3508 pixels (`sheet-geometry.getPageDimensions()`).
- The 256 floor is far below the intended sheet resolution. It rejects the 64 x 64 synthetic fixtures even when their markers and known hashes are removed.
- Boundary behavior is tested: a 255 x 255 physical-classified fixture is rejected with `CORPUS_IMAGE_TOO_SMALL`; a 256 x 256 fixture passes the floor.
- The floor does not prove physical origin. A genuine image below 256 x 256 is implausible for the specified A4/300 dpi workflow; if a future institution-approved capture method uses lower resolution, the floor must be revisited with an independently justified technical requirement.
- No image dimension is described as proof of physical origin.

---

## 7. Synthetic verification results

`tests/human-provenance-selftest.js` covers:

| Test | Result |
|---|---|
| Seven distinct states | Pass |
| Valid synthetic review structure | Pass |
| Synthetic scope stops at review acceptance | Pass |
| Missing reviewer | Rejected |
| Self-review | Rejected |
| Rejected review outcome | Rejected |
| Expired review | Rejected |
| Wrong manifest hash | Rejected |
| Modified image after review | Rejected |
| Synthetic image relabelled `physical_validation` | Technical preflight failed |
| Synthetic governance records | Technical preflight failed |
| Missing provenance review | Pending |
| Missing institutional approval | Pending; not physical |
| Synthetic test approval with mock institutional success | Review accepted only; never physical |
| Real governance gate | 13 OPEN; not authorized |
| Dimension floor 255/256 | 255 rejected; 256 accepted |
| Production CLI with synthetic test review | Rejected; exit 1; real governance unchanged |
| Production CLI without review | Pending; exit 1 |
| Simulation command changing real governance | No change; release stays BLOCKED |

No test path produced `PHYSICAL_VALIDATION_ACCEPTED`. The only path to that state requires a non-test production review and the real institutional gate approved; the real gate is currently OPEN/BLOCKED.

---

## 8. Regression and verification results

### Windows

| Check | Command | Exit | Result |
|---|---|---:|---|
| Human provenance | `node tests/human-provenance-selftest.js` | 0 | **68 assertions passed** |
| B3.8 adversarial | `node tests/adversarial-evidence-selftest.js` | 0 | **58 assertions passed** |
| B3.7 evidence classification | `node tests/evidence-class-selftest.js` | 0 | **48 assertions passed** |
| B3.6 synthetic simulation | `node tests/synthetic-governance-selftest.js` | 0 | **147 assertions passed** |
| Corpus gate | `node tests/corpus-gate-selftest.js` | 0 | **218 assertions passed**; symlink tests skipped on Windows |
| Full project suite | `npm test` | 0 | **89 suites / 4,772 assertions**, 0 failures |
| Lint | `npm run lint` | 0 | 0 errors, 0 warnings |
| Module checks | `npm run check` | 0 | 131 modules; 7 bare imports; 7 runtime dependencies |
| Build | `npm run build` | 0 | Green; 520 modules; 64 SW files, ~3,045 KB |
| Diff check | `git diff --check` | 0 | PASS; CRLF warnings only |

### Linux

B3.7 Linux evidence remains the current cross-platform symlink evidence: Ubuntu 24.04.3 WSL1 (kernel `4.4.0-26100-Microsoft`, x86_64, Node v22.14.0), not native Linux.

- `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js`: 231 assertions; all five `SYMLINK PASS` lines.
- `node tests/evidence-class-selftest.js`: 48 assertions.
- `node tests/synthetic-governance-selftest.js`: 148 assertions; synthetic symlink case executed.

B3.8/B3.9 did not re-run Linux; no new GitHub Actions run was triggered because commit/push is prohibited. The workflow is prepared for native Ubuntu execution with required-symlink mode, but that native Linux run remains outstanding.

---

## 9. Documentation and status

Updated without rewriting historical reports:

- `tests/corpus/P2.10_PROCEDURE.md` - human provenance boundary, state semantics and `verify-provenance.mjs` command.
- `tests/corpus/P2.10_COLLECTION_READINESS.md` - evidence-class, synthetic-detection and human-provenance prerequisites.
- `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md` - technical/human/institutional separation and acceptance limits.
- `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` - OP-13 independent provenance review and the rule that technical checks cannot change release status.
- `.github/workflows/p2-10-corpus-safety.yml` - B3.9 test path.
- `README.md`, `PROGRESS.md`, `Work_Log.md`, `docs/CHECKS.md` - current stage, counts and status.

The B3.6, B3.7 and B3.8 historical reports were not rewritten.

---

## 10. Actual status and safety confirmations

- Actual OD-01 to OD-13: **13 OPEN, 0 APPROVED**.
- Actual collection release: **`COLLECTION RELEASE: BLOCKED`**.
- P2.10 physical validation, P3.5 and M3 remain incomplete/blocked.
- No real participant data, photographs, names, roll numbers, faces, signatures or institutional approvals were collected, created or processed.
- No synthetic test record was treated as a real approval.
- No commit, push, merge, rebase, reset, clean, checkout or stash was performed. Pre-existing untracked user material was preserved.

---

## Final classification

`B3.9 PASS — HUMAN PROVENANCE CONTROL ENFORCED; PHYSICAL ACCEPTANCE REMAINS AUTHORIZATION-GATED`

The executable tests prove that technical preflight, synthetic scope, synthetic test records, missing/self/rejected/expired/wrong-hash reviews and the simulation command cannot independently produce `PHYSICAL_VALIDATION_ACCEPTED`. The final state requires an independent, exact-hash human provenance review and the real institutional approvals, which remain OPEN/BLOCKED. The software cannot authenticate the human or institutional evidence; that remains an external institutional responsibility.

Physical corpus collection remains unauthorised.
