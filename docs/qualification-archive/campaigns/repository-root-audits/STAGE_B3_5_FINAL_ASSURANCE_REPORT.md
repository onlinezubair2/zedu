# STAGE B3.5 - Final Assurance and Repository Status Reconciliation

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `5becf5578d649020d719083c807f94ecff5622f8`
**Remote `main`:** `5becf5578d649020d719083c807f94ecff5622f8`
**Stage:** B3.5 - independent assurance, documentation reconciliation and CI readiness
**Physical collection:** NOT AUTHORISED
**Commit/push:** NOT AUTHORISED
**Final classification:** `B3.5 PASS — REPOSITORY STATUS RECONCILED; GITHUB CI AWAITING EXECUTION`

> This stage used source inspection, synthetic tests and documentation reconciliation only. No real photographs or personal data were collected, copied, opened or processed. No physical corpus was created. No commit or push occurred.

---

## 1. Repository baseline and working-tree state

| Item | Observed |
|---|---|
| Repository root | `D:/REA cloned apps/evalBee v2` |
| Branch | `main` |
| HEAD | `5becf5578d649020d719083c807f94ecff5622f8` |
| Remote `main` | `5becf5578d649020d719083c807f94ecff5622f8` |
| Recent history | B3.3 verification (`58be0f4`), Node 20 CI fix (`29f1615`), tracked assessment script (`5861aff`), B3.3 report update (`5becf55`) |
| Existing tracked modifications before B3.5 | `tests/corpus/P2.10_COLLECTION_READINESS.md`, `tests/corpus/P2.10_OWNER_DECISIONS.md` (B3.4 cross-reference edits, uncommitted) |
| Existing untracked B3.4 material before B3.5 | `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md`, `tests/corpus/P2.10_GOVERNANCE_APPROVAL_PACKAGE.md`, `P2.10_GOVERNANCE_RECOMMENDATIONS.md`, `P2.10_INSTITUTIONAL_SIGNOFF.md`, `P2.10_COLLECTION_RELEASE_CHECKLIST.md` |
| Pre-existing unrelated untracked material | `SESSION-2026-12-08.md`, `Worked exam files/50 MCQs test pack/`, `zedeco-review-*.md` |

All pre-existing user material was preserved. No reset, clean, checkout, stash, rebase, amend, commit or push was performed. The B3.5 documentation edits remain in the working tree and are not published; the remote remains at `5becf55`.

---

## 2. B3.0-B3.4 report inventory

| Stage | Actual file | Status |
|---|---|---|
| B3.0 | `STAGE_B3_0_IMPLEMENTATION_REPORT.md` | Present |
| B3.1 | `STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md` | Present (actual report) |
| B3.1 (named in B3.4/B3.5 directives) | `STAGE_B3_1_SOURCE_AUDIT_REPORT.md` | **Absent** |
| B3.2 | `STAGE_B3_2_IMPLEMENTATION_REPORT.md` | Present |
| B3.3 | `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md` | Present |
| B3.4 | `STAGE_B3_4_GOVERNANCE_APPROVAL_PACKAGE_REPORT.md` | Present (working tree; uncommitted) |

No B3.0-B3.4 report is duplicated. No B3.0, B3.2, B3.3 or B3.4 report is missing. The only filename discrepancy is the B3.1 file described below.

The B3.4 governance package and report were prepared in the working tree but not committed. B3.5 preserves them and does not rewrite them.

---

## 3. Resolution of the B3.1 filename discrepancy

The B3.4 and B3.5 directives name `STAGE_B3_1_SOURCE_AUDIT_REPORT.md`. That file does **not** exist. The actual B3.1 report is:

`STAGE_B3_1_INDEPENDENT_CORPUS_CONTROL_AUDIT.md`

That file is the report used during B3.4 and in this stage. Its contents match the B3.1 conclusions cited by B3.2 and the governance package: `B3.1 FAIL`, F-01 truth completeness/token validation, F-02 unread-question denominator, plus F-03 to F-06.

The B3.4 report and governance package already recorded the absence and identified the actual file. B3.5 verified those references and did not rename, delete or duplicate any historical report. The historical B3.1 filename is preserved; no silent substitution was made.

---

## 4. Independent source and evidence review

### Directly inspected source evidence

The following current source was inspected directly in this stage:

| Concern | Source location | Evidence |
|---|---|---|
| Truth-field completeness and answer tokens | `tests/corpus/corpus-manifest.mjs:28`, `:245`, `:392` | `CORPUS_QUESTION_COUNT = 25`; `validateTruthField` checks missing, format, length and token domain for all three truth fields; `CORPUS_TRUTH_MISSING`, `CORPUS_TRUTH_LENGTH`, `CORPUS_TRUTH_TOKEN`, `CORPUS_TRUTH_FORMAT` |
| Denominator integrity and malformed reads | `tests/corpus/corpus-gate.mjs:36`, `:263`, `:330` | `ScoringValidationError`; `validateScoringInput`; `scoreImage` iterates all `SCORING_OPTIONS` for every adjudicated question and counts missing marks |
| Realpath and symlink containment | `tests/corpus/corpus-manifest.mjs:98`, `:224`, `:316`; `tests/corpus/corpus-gate.mjs:129` | `isPathInside`; `resolveImagePath` lexical + `fs.realpathSync` + inside + file check; manifest realpath check; gate re-resolves before reading |
| Case-normalised diversity and copier checks | `tests/corpus/corpus-manifest.mjs:114`, `:118`, `:466` | `normaliseIdentifier`; `distinctIdentifiers`; normalised copier/phone/printer/paper/student sets and combination keys |
| Executable regression tests | `tests/corpus-gate-selftest.js:256`, `:562`, `:640`, `:666`, `:731`, `:945` | Actual `validateCorpus`/`scoreImage` execution; partial/missing/malformed reads; synthetic EVB-S25 recognition-to-scoring; TOCTOU re-resolution |
| Required-symlink Linux mode | `tests/corpus-gate-selftest.js:295`, `:305`, `:870`, `:965` | `ZEDU_REQUIRE_SYMLINK_TESTS=1`; five named tests; required-mode execution-count assertion |
| GitHub Actions workflow | `.github/workflows/p2-10-corpus-safety.yml` | Ubuntu runner, Node 20, required-symlink env, `npm ci`, pipefail, five-line confirmation, full suite, lint, check, build |
| Governance decisions | `tests/corpus/P2.10_OWNER_DECISIONS.md` | 13 OD rows, 13 `OPEN`, no `APPROVED` rows |
| Release status | `tests/corpus/P2.10_COLLECTION_RELEASE_CHECKLIST.md` | `COLLECTION RELEASE: BLOCKED`; all governance/operational rows `NOT EVIDENCED` |

Direct source inspection supports the recorded B3.2/B3.3 conclusions. No source defect was found in this stage.

### Previously reported test evidence

- B3.2 reported a Windows focused corpus suite of 158 assertions and a full suite of 85 suites / 4,391 assertions.
- B3.3 reported Linux focused 231 assertions with all five symlink tests, Linux full suite 85 / 4,459, and GitHub Actions run `49128968387` success.
- This stage inspected the GitHub run and its logs; it did not rely only on the B3.3 report text.

### Independently executed in B3.5

- Windows `node tests/corpus-gate-selftest.js`: **217 assertions passed**, exit 0; symlink tests skipped by Windows `EPERM`.
- Windows `npm test`: **85 suites / 4,450 assertions**, 0 failures.
- `npm run lint`: 0 errors, 0 warnings.
- `npm run check`: 131 modules resolve, 7 bare imports declared, 7 runtime dependencies used.
- `npm run build`: green, 520 modules, 64 service-worker files, ~3,045 KB.
- Workflow YAML parse with `js-yaml`: workflow/job/runner/env/steps validated.

### Evidence inspected but not independently executed in B3.5

- The Linux symlink execution is the previously executed GitHub Actions run `49128968387` on commit `5861aff`. Its logs were inspected: five `SYMLINK PASS` lines, `symlink tests passed: 5`, full suite green, lint/check/build green. It was not re-run on a local Linux host in B3.5.
- No real-corpus gate, physical sheet, camera, institutional approval or participant data exists to execute.

---

## 5. README and project-status corrections

The following stale current-status statements were corrected. Historical session entries and old reports were not rewritten.

| File | Correction |
|---|---|
| `README.md` | Replaced the B3.1-only "failed/corrective work required" status with B3.2 corrections, B3.3 verification/CI, B3.4 governance package and B3.5 assurance; updated counts to 85 / 4,450 Windows and 85 / 4,464 CI; records all ODs `OPEN`, collection `BLOCKED`, P2.10 incomplete, P3.5 blocked and M3 unreleased |
| `PROGRESS.md` | Updated the top "Start here" status, status snapshot, current work item, next action, work items done, open blockers, audit reconciliation, "where latest work lives" and validation table; appended a B3.5 session entry |
| `Work_Log.md` | Appended a B3.5 session entry recording the assurance, report inventory, direct execution, CI inspection and governance status |
| `docs/CHECKS.md` | Updated the current summary/detail counts, corpus suite description (217 Windows / 231 Linux), governance row, physical-corpus status and B3.1-to-B3.2/B3.3 correction history |

The remaining `4277`/`44` references are inside historical B3.1/B3.2 session entries and old reports. They were deliberately left unchanged as historical evidence.

---

## 6. GitHub Actions workflow inspection

File: `.github/workflows/p2-10-corpus-safety.yml`

Static inspection results:

- YAML parses successfully with `js-yaml`; workflow name `P2.10 Corpus Safety`, job `Corpus safety and regression`, 9 steps.
- Runner: `ubuntu-latest`.
- Node.js: 20, with the documented `canvas@2.11.2` prebuilt-binary rationale.
- Required-symlink environment: `ZEDU_REQUIRE_SYMLINK_TESTS: '1'`.
- Dependency install: `npm ci` from the lockfile.
- Test command: `node tests/corpus-gate-selftest.js | tee corpus-selftest.log` under `set -o pipefail`, so a failing test propagates.
- Skip protection: `grep -c '^SYMLINK PASS:'` must equal 5, otherwise the job fails.
- Additional checks: full `npm test`, lint, module checks and build.
- Permissions: `contents: read`.
- Triggers: push to `main`, pull request to `main` (path filtered), and `workflow_dispatch`.
- No artifact upload, publication, secret, personal data or external corpus access. The workflow runs only repository code and synthetic fixtures.
- It does not access a real corpus directory or upload a corpus artifact.

Execution status:

- **Historical code commit `5861aff`: `EXECUTED AND PASSED`.** GitHub Actions run `49128968387` (job `151127295137`) completed successfully. URL: `https://github.com/onlinezubair2/zedu/actions/runs/49128968387`. Logs inspected: five `SYMLINK PASS` lines, `symlink tests passed: 5`, full suite 85 suites / 4,464 assertions, lint, module checks and build all green.
- **Current uncommitted B3.4/B3.5 documentation state: `READY FOR GITHUB EXECUTION — NOT YET EXECUTED`.** No push was permitted, so no workflow run exists for the current working tree. The workflow paths do include `tests/corpus/**`, so a future authorised push will trigger it.

The directive's premise that GitHub Actions execution remains outstanding is superseded for the code commit by the real, inspected run above. It remains accurate only for the uncommitted B3.4/B3.5 documentation state.

---

## 7. Governance consistency review

The governance documents agree on the required controls:

- **Composition:** 40 core photographs + 10 degraded photocopies + 10 tilted handheld captures = 60; five anonymised participants, two phones, two lighting conditions, two instruments, at least two printers and two paper stocks; every core combination present.
- **Single copier:** all ten photocopies must record one identical, non-empty copier identifier; `printer` is not a substitute.
- **Anonymisation:** codes only; no names, rolls, faces, signatures, contact details or unnecessary identifiers; no identity key in the repository or corpus directory; image inspection and quarantine are required.
- **External storage:** corpus and manifest outside the public repository; the gate fails closed on inside-repository paths; `.gitignore` is secondary only.
- **Restricted access:** named, least-privilege roles; no shared accounts; access review and revocation.
- **Retention/deletion:** bounded proposed retention; complete deletion including backups; non-personal deletion evidence.
- **Incident response:** role-based escalation, containment, no unapproved upload service.
- **Labelling/adjudication:** two independent labellers and a distinct third adjudicator; independence declarations.
- **Institutional approval:** all thirteen OD decisions must be approved or documented `NOT APPLICABLE`; `OD-12` is the final release gate.
- **Final release:** the release checklist remains fail-closed at `COLLECTION RELEASE: BLOCKED`.

No completed sign-off template is treated as a signed approval. No institutional approval was invented.

---

## 8. OD-01 through OD-13 status

All thirteen decisions remain `OPEN` in `tests/corpus/P2.10_OWNER_DECISIONS.md`:

| ID | Topic | Status | Blocker |
|---|---|---|---|
| OD-01 | Consent and authorisation | `OPEN` | Yes |
| OD-02 | Permitted purpose and reuse | `OPEN` | Yes |
| OD-03 | Participation, withdrawal and non-participation | `OPEN` | Yes |
| OD-04 | Data custodian, operators and access | `OPEN` | Yes |
| OD-05 | External storage, encryption and transfer | `OPEN` | Yes |
| OD-06 | Retention period | `OPEN` | Yes |
| OD-07 | Deletion | `OPEN` | Yes |
| OD-08 | Withdrawal handling and derived data | `OPEN` | Yes |
| OD-09 | Backup and recovery | `OPEN` | Yes |
| OD-10 | Accidental identifying content | `OPEN` | Yes |
| OD-11 | Labellers and adjudicator | `OPEN` | Yes |
| OD-12 | Authorization to begin physical collection | `OPEN` | Yes (final gate) |
| OD-13 | Incident escalation | `OPEN` | Yes |

The B3.4 recommendations remain recommendations only. The sign-off form remains blank/`PENDING INSTITUTIONAL APPROVAL`. The collection release checklist remains `COLLECTION RELEASE: BLOCKED`.

---

## 9. Files modified and reasons

Modified current-status documents:

- `README.md` - removed stale B3.1-only status and counts; recorded B3.2-B3.5, governance package, all ODs `OPEN`, collection `BLOCKED`, P2.10 incomplete, P3.5 blocked and M3 unreleased.
- `PROGRESS.md` - updated current snapshot, validation table, latest-work orientation and B3.5 session entry; historical session entries preserved.
- `Work_Log.md` - appended the B3.5 session entry; historical entries preserved.
- `docs/CHECKS.md` - updated current test counts, corpus-suite description, governance row and physical-corpus status.

Created:

- `STAGE_B3_5_FINAL_ASSURANCE_REPORT.md` - this report.

No application source, test, workflow, corpus-composition, recognition/scoring or threshold file was changed in B3.5. The B3.4 governance documents and report were preserved as previously created.

---

## 10. Verification results

| Check | Command | Exit | Result |
|---|---|---:|---|
| Focused corpus suite | `node tests/corpus-gate-selftest.js` | 0 | **217 assertions passed** on Windows; symlink tests skipped by `EPERM` |
| Full self-test suite | `npm test` | 0 | **85 suites / 4,450 assertions**, 0 failures |
| Lint | `npm run lint` | 0 | 0 errors, 0 warnings |
| Module checks | `npm run check` | 0 | 131 modules resolve; 7 bare imports declared; 7 runtime dependencies used |
| Build | `npm run build` | 0 | 520 modules; 64 service-worker files, ~3,045 KB; pre-existing chunk warning only |
| Workflow static validation | `js-yaml` parse | 0 | Workflow/job/runner/env/steps parsed successfully |
| Whitespace/diff check | `git diff --check` | 0 | PASS; CRLF conversion warnings only |
| GitHub Actions evidence | `gh run view 49128968387` | n/a | **success** on `5861aff`; five symlink tests passed; full suite/lint/check/build green |

The Linux/GitHub 231-assertion corpus result and 4,464-assertion full-suite result are from the inspected GitHub run, not independently re-executed in B3.5. The Windows 217/4,450 results were independently executed in B3.5.

---

## 11. Outstanding blockers

- **Institutional approvals:** OD-01 through OD-13 remain `OPEN`; no approval evidence exists.
- **Collection release:** `COLLECTION RELEASE: BLOCKED`; no physical collection is authorised.
- **Physical P2.10 validation:** no physical corpus exists; the gate has not been measured on real sheets. P2.10 is incomplete.
- **P3.5 / M3:** P3.5 remains blocked by P2.10; M3 has not been released.
- **Remote publication:** the B3.4/B3.5 documents and the corrected README/PROGRESS/Work_Log/CHECKS are in the working tree only. Remote `main` remains `5becf55` because commit/push is prohibited. A future authorised publication is required for GitHub to reflect this reconciliation.
- **CI for the current uncommitted documentation state:** `READY FOR GITHUB EXECUTION — NOT YET EXECUTED`; the historical code commit `5861aff` has a successful, inspected run.
- **Other owner tasks:** P0.8 real-device spike and Q1.3 approved backend remain outstanding.

---

## 12. Confirmation: no physical participant data

No real photographs, personal data, participant records, identity keys, consent records, corpus images, real manifests or truth files were collected, copied, opened, processed, created or transmitted in this stage. All test evidence is synthetic or documentation-only. Physical collection remains unauthorised.

---

## 13. Confirmation: no commit or push

No commit, push, merge, rebase, reset, clean, checkout or stash was performed. The working tree contains the B3.5 documentation edits, the preserved B3.4 documents, and the pre-existing untracked user material.

---

## Final classification

`B3.5 PASS — REPOSITORY STATUS RECONCILED; GITHUB CI AWAITING EXECUTION`

The PASS is limited to repository/status reconciliation and assurance. The literal "GitHub CI awaiting execution" clause applies to the current uncommitted B3.4/B3.5 documentation state; the historical code commit `5861aff` already has a successful, inspected GitHub Actions run (`49128968387`). This PASS does not mean institutional approvals exist, physical collection is authorised, P2.10/P3.5/M3 are complete, or the B3.4/B3.5 documents have been published.
