# STAGE B3.10 - Final Read-Only Assurance Audit

- Date: 2026-12-14
- Repository: `D:\REA cloned apps\evalBee v2`
- Branch: `main`
- HEAD: `5becf5578d649020d719083c807f94ecff5622f8`
- `origin/main`: `5becf5578d649020d719083c807f94ecff5622f8`
- Audit mode: read-only; only this report was added. No product code, tests, corpus, governance file, checklist, or status file was changed. No commit or push was performed.
- Final classification: **B3.10 FAIL - CRITICAL PRODUCTION CONTROL BYPASS IDENTIFIED**

## 1. Scope and read-only method

The audit inspected the B3.6-B3.9 implementation, the production corpus gate, the production provenance verifier, the seven human-provenance states, institutional authorization parsing, synthetic-evidence isolation, image-dimension handling, symlink/filesystem behavior, test coverage, CI configuration, and real governance status.

The audit executed one isolated dynamic probe under `D:\Temp\opencode\b310-probe.mjs`. The probe generated temporary corpora under the system temporary directory and imported the repository modules without writing to repository files. No canonical corpus, synthetic registry, real owner-decision register, release checklist, or test fixture was modified.

The full `npm test` suite was not re-run. Several suites call `runSimulation()` or regenerate the canonical synthetic corpus under `tests/corpus/synthetic-governance/corpus`; running them would violate the read-only constraint. Previously executed B3.9 results are cited as historical evidence in section 9, not as fresh B3.10 execution.

Read-only inspection commands included:

```text
git rev-parse HEAD
git rev-parse origin/main
git status --porcelain -uall
git diff --check
node D:\Temp\opencode\b310-probe.mjs
```

`git diff --check` reported no whitespace errors. Git emitted LF/CRLF conversion warnings for pre-existing working-copy text files during status checks; those are not whitespace errors and were not caused by this audit.

## 2. Baseline and file scope

At audit start the working tree already contained uncommitted B3.4-B3.9 material:

- 149 entries with `git status --porcelain -uall`.
- 33 entries with the default `git status --porcelain`, because untracked directories are collapsed.
- The entries include B3.6-B3.9 reports, provenance self-tests, synthetic-governance tooling, the synthetic fingerprint registry, generated synthetic corpus files, and the B3.4 cross-reference changes.
- The real governance files were already uncommitted modifications from earlier stages.

This audit did not alter those files. The only new path from B3.10 is this report. The real owner-decision register and release checklist remain untouched.

## 3. Technical preflight and synthetic-governance isolation

The synthetic-evidence controls remain sound in source and in the isolated probe:

- `tests/corpus/corpus-manifest.mjs` consults the synthetic fingerprint registry before treating a manifest as a physical collection.
- Relabeling a generated synthetic corpus as `physical_validation` in the probe produced `CORPUS_SYNTHETIC_FIXTURE` and `CORPUS_SYNTHETIC_MARKER` errors. The synthetic fixtures also produced expected small-dimension errors because generated synthetic images are below the 256-pixel floor.
- Synthetic governance records are detected before an approval state can be represented.
- The B3.8/B3.9 tests cover relabeling, mixed-origin corpora, synthetic governance records, and simulation-only output paths.

No source-level bypass of the synthetic-fingerprint or synthetic-marker checks was found. The B3.8 residual limitation remains: a fully re-encoded, upscaled synthetic image with all markers stripped and a new SHA-256 is not distinguishable by the automated fingerprint controls, so human provenance review remains required.

## 4. Human provenance control

The seven states are present in `tests/corpus/human-provenance.mjs`:

- `TECHNICAL_PREFLIGHT_PASSED`
- `TECHNICAL_PREFLIGHT_FAILED`
- `PROVENANCE_REVIEW_PENDING`
- `PROVENANCE_REVIEW_REJECTED`
- `PROVENANCE_REVIEW_ACCEPTED`
- `INSTITUTIONAL_APPROVAL_PENDING`
- `PHYSICAL_VALIDATION_ACCEPTED`

The review validator binds the review to the manifest SHA-256, dataset fingerprint, and image inventory. The isolated probe confirmed rejection of:

- A self-review (`PROVENANCE_SELF_REVIEW`).
- An expired review (`PROVENANCE_REVIEW_EXPIRED`).
- A review with a wrong manifest hash (`PROVENANCE_HASH_MISMATCH`).

The production CLI `tests/corpus/verify-provenance.mjs` reads the real governance files, passes `allowTestRecord: false`, and exits `0` only for `PHYSICAL_VALIDATION_ACCEPTED` (`verify-provenance.mjs:44,56-57,82`).

However, the provenance boundary fails at the exported acceptance function:

- `validateProvenanceReview()` copies the caller's `testRecord` value into its result (`tests/corpus/human-provenance.mjs:161`).
- `evaluatePhysicalValidation()` treats a `testRecord` value of `false` as a non-test production review (`tests/corpus/human-provenance.mjs:243-248`).
- The flag is caller-controlled. A test caller can set `testRecord: false` and `syntheticNotice: false` on a synthetic audit review, and the review is no longer capped at `PROVENANCE_REVIEW_ACCEPTED`.
- The B3.9 self-test at `tests/human-provenance-selftest.js:230` uses a default `testRecord: true` review and even supplies `{ ok: true, source: 'real_governance_files' }`; the test-record cap, not the institutional gate, prevents final acceptance. The test does not exercise a synthetic review with the flag set to `false`.

This is not authentication of the test-record boundary; it is a self-declared flag.

## 5. Institutional authorization

The real institutional gate is currently blocked:

- 13 OD decisions are `OPEN`.
- 0 are `APPROVED`.
- The release checklist does not contain the approval marker.
- `readRealInstitutionalGate()` returns `ok: false`.

The isolated probe confirmed that the production-style path with the real gate returns `INSTITUTIONAL_APPROVAL_PENDING`. The production CLI therefore remains safe with the current real governance files.

The exported acceptance function is not safe against a forged gate object:

- `evaluatePhysicalValidation()` accepts any caller-supplied `institutional` object.
- It requires only `institutional.source === 'real_governance_files'` and `institutional.ok === true` (`tests/corpus/human-provenance.mjs:249-256`).
- There is no opaque token, provenance check, or internal coupling that prevents a caller from constructing that object directly.

The probe supplied:

```js
{
  institutional: { ok: true, source: 'real_governance_files' }
}
```

with a structurally valid non-test audit review and obtained:

```text
forgedGateState: PHYSICAL_VALIDATION_ACCEPTED
```

The same review with the real gate returned `INSTITUTIONAL_APPROVAL_PENDING`. This demonstrates that the final state can be reached through an alternate internal API path without real institutional approval.

A second institutional-authorization gap is structural:

- `evaluateInstitutionalGate()` parses only the last cell of each `| OD-` row as the status (`human-provenance.mjs:173`).
- It checks the release marker as a substring (`human-provenance.mjs:178`).
- It does not require the OD register's answer, approver, or date fields, although the register's own note says an `APPROVED` decision requires them.
- It does not require a signatory or date in the release checklist, only the marker text.

The probe constructed in-memory text with 13 rows whose final status was `APPROVED` and the approval marker, with no answer/approver/date data. The gate returned:

```text
ok: true
openCount: 0
approvedCount: 13
releaseApproved: true
```

Software cannot authenticate a human signature. It can, however, enforce the documented record structure. The current gate does not do so.

## 6. End-to-end acceptance state machine

The intended transition behavior is:

1. Technical preflight passes.
2. A missing review yields `PROVENANCE_REVIEW_PENDING`.
3. An invalid, expired, self-authored, or hash-mismatched review yields `PROVENANCE_REVIEW_REJECTED`.
4. A test-record review cannot yield physical acceptance.
5. A non-test production review with real institutional approval pending yields `INSTITUTIONAL_APPROVAL_PENDING`.
6. Only a non-test production review plus real institutional approval yields `PHYSICAL_VALIDATION_ACCEPTED`.

The real CLI path follows this sequence and is safe with the current open governance status.

The exported API path does not. The isolated probe produced this exact transition:

```text
preflightOk: true
realGateState: INSTITUTIONAL_APPROVAL_PENDING
forgedGateState: PHYSICAL_VALIDATION_ACCEPTED
```

This violates the B3.10 requirement that no alternate CLI, API, import, or internal function can bypass the production controls.

## 7. Synthetic-evidence and image-dimension controls

The isolated probe confirmed:

- A synthetic corpus relabeled as physical is rejected by the synthetic fingerprint and marker checks.
- A 255-pixel image is rejected with `CORPUS_IMAGE_TOO_SMALL`.
- A 256-pixel image passes the dimension floor.

The 256-pixel floor is documented as anti-tamper screening, not proof that an image is a genuine physical capture. The A4/300dpi target remains 2480x3508. The B3.8 transformed-synthetic-image limitation remains and requires human review.

These controls are acceptable as screening controls, subject to the documented limitation. They do not cure the acceptance-path bypass in section 5.

## 8. Filesystem safety and symlinks

Source inspection confirms that the corpus gate resolves the corpus directory, manifest, and image files through real-path resolution, and the production gate re-resolves images before reading them. The B3.7 Linux evidence reported all five required symlink tests as `SYMLINK PASS` on WSL1 Ubuntu 24.04.3.

B3.9 did not re-run Linux tests. The current Windows environment skips symlink tests, and no CI run exists for the B3.9 working tree. Therefore:

- Filesystem source controls: acceptable.
- TOCTOU residual risk: documented.
- Current B3.9 Linux execution evidence: not available.
- Current CI execution evidence for B3.6-B3.9: not available.

## 9. Test and CI evidence

Historical B3.9 execution evidence, from the B3.9 report:

- Human provenance self-test: 68 assertions.
- Full suite: 89 suites, 4,772 assertions.
- Lint, check, and build: green.
- `git diff --check`: 0 whitespace errors.

That evidence is historical. B3.10 did not re-run the full suite because the suite regenerates canonical project fixtures.

B3.10 did execute the isolated probe described in section 1. It produced the critical forged-gate result and the expected rejections for self-review, expiry, and hash mismatch.

CI status:

- Last recorded run: `49128968387`, which predates B3.6-B3.9.
- The workflow `.github/workflows/p2-10-corpus-safety.yml` is configured with `ZEDU_REQUIRE_SYMLINK_TESTS: '1'` and requires exactly five `SYMLINK PASS:` lines (`workflow:45,68-70`).
- That workflow has not executed for the current B3.9 working tree.
- The latest Linux evidence is B3.7 WSL1, not native Linux.
- The B3.9 report explicitly states that B3.8/B3.9 did not re-run Linux.

The B3.9 test suite does not cover the forged institutional object or the self-declared `testRecord: false` path. Its prior PASS therefore does not establish the B3.10 acceptance criterion.

## 10. Findings and severity

| ID | Severity | Finding | Evidence | Effect |
| --- | --- | --- | --- | --- |
| F-01 | Critical | Exported `evaluatePhysicalValidation()` accepts a caller-forged `institutional` object with `source: 'real_governance_files'` and `ok: true`. | `human-provenance.mjs:219-256`; probe returned `PHYSICAL_VALIDATION_ACCEPTED`. | An internal API caller can reach physical acceptance without real institutional approval. This violates the no-bypass requirement and invalidates the B3.9 PASS claim. |
| F-02 | High | `evaluateInstitutionalGate()` validates only the last cell of OD rows and the release-marker substring; it does not require OD answer/approver/date fields or checklist signatory/date fields. | `human-provenance.mjs:165-195`; probe returned `ok: true` for 13 `APPROVED` rows with no authorization fields. | A forged or incomplete "real governance" text can satisfy the gate. Software cannot authenticate signatures, but it can enforce documented record structure. |
| F-03 | High | The test-record boundary is a self-declared flag. A caller can set `testRecord: false` on a synthetic review. | `human-provenance.mjs:161,243-248`; B3.9 self-test `human-provenance-selftest.js:230` covers only `testRecord: true`. | A synthetic review can evade the test cap. With an approved real gate it could be accepted; with the forged gate it reaches final immediately. |
| F-04 | Medium | No current Linux execution evidence for B3.9 and no CI run for B3.6-B3.9; latest Linux evidence is B3.7 WSL1. | B3.9 report Linux section; workflow not run since `49128968387`. | Cross-platform and symlink assurance for the B3.9 code is not current. |
| F-05 | Informational | Reviewer independence and institutional identity are self-declared; the software cannot authenticate them. | B3.9 trust-boundary documentation; validator fields. | Acceptable only as a documented trust boundary, not as proof of human identity. |
| F-06 | Informational | Filesystem checks have a residual TOCTOU window between validation and reading. | B3.8/B3.9 source and prior reports. | Residual risk; B3.7 symlink tests passed on WSL1, but B3.9 was not re-run. |
| F-07 | Low | Synthetic governance-record scanning is root-oriented. | `corpus-manifest.mjs` governance-record scan. | Low impact because such files are not read as institutional approval. |

## 11. Actual status and no changes

- Real OD-01 through OD-13: 13 `OPEN`, 0 `APPROVED`.
- Real collection release: `BLOCKED`, with five checklist markers still present.
- No real owner decision was marked approved.
- No collection release was approved.
- No real data was added.
- No product code, test, corpus, governance file, checklist, or status document was changed by this audit.
- Only `STAGE_B3_10_FINAL_READ_ONLY_ASSURANCE_REPORT.md` was added.
- No commit or push was performed.

## 12. Final classification

**B3.10 FAIL - CRITICAL PRODUCTION CONTROL BYPASS IDENTIFIED**

The production CLI with the current real governance files is fail-closed. The exported internal acceptance API is not. A caller can supply a non-test review and a forged `institutional` object to obtain `PHYSICAL_VALIDATION_ACCEPTED` without genuine institutional authorization. The institutional gate also accepts an in-memory OD text with 13 statuses and the release marker but no approval fields.

B3.9 cannot be accepted as a final PASS on the basis of its own test suite because the suite does not exercise these paths. The current B3.9 tree also lacks fresh Linux and CI evidence.

A corrective stage is required before any B3.10 PASS. The read-only constraint was respected; no fix was implemented here.
