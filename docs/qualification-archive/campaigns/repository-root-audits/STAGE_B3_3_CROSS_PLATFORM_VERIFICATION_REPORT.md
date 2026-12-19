# STAGE B3.3 - Cross-Platform Filesystem Verification and Scoring Integrity Assurance

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Baseline branch / HEAD:** `main` / `c7c3bcc7461deabae643a49d68ba16491e412039`
**Upstream:** `origin/main`
**Stage:** B3.3 - verification and bounded hardening after B3.2
**Evidence class:** source inspection, automated workflows and synthetic fixtures only
**Final classification:** `B3.3 PASS — CROSS-PLATFORM CONTROLS VERIFIED`

> B3.3 uses source inspection, automated workflows and synthetic fixtures only. No real photographs or personal data were collected or processed. Physical P2.10 validation remains incomplete and collection remains unauthorised.

---

## 1. Executive verdict

The obligations left open by B3.2 are now verified:

- All five symlink tests were executed on a real Linux filesystem and passed individually.
- A permanent Ubuntu-based workflow was added with a required-symlink mode that fails instead of skipping.
- Scoring edge cases now cover partial option reads, duplicate reads, unknown questions/options, invalid states and missing truth; malformed recognition output fails the image measurement with a diagnostic.
- A synthetic EVB-S25 sheet was driven through the actual sampling and routing modules and the actual `scoreImage`; a deliberately incomplete result scored 80/100, not an inflated 100%.
- The published B3.2 commit and report state were reconciled; the report's "no commit or push" statement is a reporting-timeline discrepancy, not an implementation defect.

Windows and Linux verification both completed. Linux lint, module checks and build are green. The GitHub Actions workflow was created, YAML-validated, and then executed successfully on GitHub after the authorised push: run `49128968387` completed with all steps green. Two CI prerequisites discovered during that run were corrected: Node 20 is used because `canvas@2.11.2` publishes a Node 20 prebuilt but not a Node 22 one, and the documented `scripts/assess-education-dataset.mjs` test dependency is now tracked instead of gitignored.

---

## 2. Repository baseline and preservation

| Item | Observed |
|---|---|
| Repository root | `D:/REA cloned apps/evalBee v2` |
| Branch | `main` |
| HEAD | `c7c3bcc7461deabae643a49d68ba16491e412039` |
| Upstream | `origin/main` |
| Remote `main` | `c7c3bcc7461deabae643a49d68ba16491e412039` (confirmed with `git ls-remote`) |
| Staged before work | None |
| Modified tracked before work | None |
| Untracked before work | `SESSION-2026-12-08.md`, `Worked exam files/50 MCQs test pack/`, `zedeco-review-bundle.md`, `zedeco-review-part1.md`, `zedeco-review-part2.md`, `zedeco-review-part3.md` |

All pre-existing untracked user material was preserved. No reset, clean, checkout, stash, rebase or amend was performed. The verification work itself did not commit or push. After explicit user authorisation, the B3.3 changes were published in commits `58be0f4` (B3.3 controls), `29f1615` (Node 20 CI compatibility) and `5861aff` (tracked assessment script required by the test suite). Build output under ignored `dist/` was regenerated. Temporary Linux verification files were created outside the repository and removed afterwards. The temporary WSL distribution used for Linux verification was unregistered and its files removed.

---

## 3. B3.2 publication reconciliation

The B3.2 report (`STAGE_B3_2_IMPLEMENTATION_REPORT.md`, section 13) states that no commit or push occurred. The implementation was subsequently published in commit `c7c3bcc7461deabae643a49d68ba16491e412039` after an explicit user push request.

This is recorded as a **reporting-timeline discrepancy**, not an implementation defect:

- The B3.2 source content in the published commit matches the implementation report.
- The historical B3.2 report was not rewritten.
- No source or report inconsistency was found beyond the commit/push timeline statement.

---

## 4. Symlink verification

### Environment

The Windows host has WSL2 configured as the default but no installed distribution, and WSL2 could not start because the Virtual Machine Platform/Hyper-V configuration is unavailable. A temporary **WSL1** Ubuntu environment was therefore imported from the Ubuntu 24.04.3 base rootfs and used for verification:

- Distribution: Ubuntu 24.04.3 LTS (Noble Numbat)
- Kernel: `4.4.0-26100-Microsoft` (WSL1)
- Architecture: x86_64
- Node.js: v22.14.0
- npm: 10.9.2
- Filesystem: Linux ext4 inside the WSL distribution; test fixtures under `/tmp`

The focused suite was run from a Linux-filesystem copy of the repository at `/root/zedu`. The temporary distribution was unregistered and the temporary files were removed after the run.

### Required command and result

```bash
ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js
```

Result: **exit 0, 231 assertions passed**. Each of the five required symlink tests reported an individual pass line:

1. `SYMLINK PASS: symlink inside corpus pointing outside is rejected`
2. `SYMLINK PASS: symlink inside corpus pointing into the repository is rejected`
3. `SYMLINK PASS: symlink inside corpus pointing inside the corpus is allowed`
4. `SYMLINK PASS: dangling symlink is rejected safely`
5. `SYMLINK PASS: manifest symlink pointing outside is rejected`

A sixth symlink-dependent regression test was also executed on Linux: after a valid corpus was validated, the first image was replaced by a symlink pointing outside, and re-resolution immediately before measurement rejected it. This test is included in the 231 assertions.

No required symlink test was skipped on Linux.

### Required-test mode

`ZEDU_REQUIRE_SYMLINK_TESTS=1` was added to `tests/corpus-gate-selftest.js`:

- On a symlink-capable host, all five tests run and print `SYMLINK PASS: ...`.
- If file symlinks cannot be created, the suite registers a failing assertion instead of printing a skip.
- The required mode additionally asserts that all five named symlink tests executed.
- Local Windows execution without the variable retains the documented skip message and does not claim the tests passed.

---

## 5. Cross-platform workflow

Created `.github/workflows/p2-10-corpus-safety.yml`.

Workflow properties:

- Runs on pushes to `main` and pull requests to `main` when corpus, recognition-service, script, package or workflow files change.
- Supports `workflow_dispatch`.
- Runs on `ubuntu-latest`.
- Uses Node.js 20 via `actions/setup-node` with npm cache. Node 20 is required because `canvas@2.11.2` publishes a linux-glibc prebuilt for Node 20 (ABI 115) but not for Node 22 (ABI 127); the Node 22 attempt failed at `npm ci` when the runner lacked Pixman/Cairo headers.
- Installs reproducibly with `npm ci`.
- Sets `ZEDU_REQUIRE_SYMLINK_TESTS=1`.
- Runs the corpus self-test and tees the log.
- Counts `SYMLINK PASS:` lines and fails unless exactly five are present.
- Runs the complete self-test suite, lint, module checks and build.

The YAML was parsed successfully with `js-yaml` (`workflow=P2.10 Corpus Safety`, 9 steps). The first Node 22 run failed at `npm ci` because of the `canvas` prebuilt gap. A second run on Node 20 installed dependencies and passed the required symlink self-test, then failed the full suite because `tests/dataset-assessment-selftest.js` executes `scripts/assess-education-dataset.mjs`, which was documented in the project logs but incorrectly listed in `.gitignore`. The script is now tracked, the ignore entry was removed, and `scripts/**` was added to the workflow path filters. The third run passed all steps:

- Run URL: `https://github.com/onlinezubair2/zedu/actions/runs/49128968387`
- Job: `Corpus safety and regression`
- Result: **success** (all steps green, including required symlink self-test, five-symlink confirmation, full suite, lint, module checks and build).

---

## 6. Scoring edge-case verification

`scoreImage` now validates the recognition contract before scoring. It refuses to score missing truth and rejects malformed output with a `ScoringValidationError` carrying one of these codes:

- `SCORING_RESULT_INVALID`
- `SCORING_TRUTH_INVALID`
- `SCORING_TRUTH_MISSING`
- `SCORING_READS_INVALID`
- `SCORING_REVIEWS_INVALID`
- `SCORING_READ_INVALID`
- `SCORING_UNKNOWN_QUESTION`
- `SCORING_UNKNOWN_OPTION`
- `SCORING_INVALID_STATE`
- `SCORING_DUPLICATE_READ`
- `SCORING_REVIEW_STATE_MISMATCH`

The gate prints `[corpus-gate] MEASUREMENT ERROR <file>: [<code>] <message>` and aborts before reporting an accuracy result. No malformed record is silently discarded.

### Final scoring contract

- Truth is a Map from image file to ordered adjudicated answers.
- Each expected question contributes four option marks (A-D) to the denominator.
- Each read is `{ questionId: integer in 1..N, option: A-D, state: marked|empty|review }`.
- Exactly one read is allowed per question+option pair.
- Missing questions and missing option reads are allowed; they contribute missing marks and can never count as correct.
- Review-routed questions keep all four marks in the denominator and report them as review, not correct.
- Invalid, duplicate, out-of-range or ambiguous recognition records fail the image measurement.
- The silent-rate denominator remains auto-accepted marks only.

### Tests added

- Question with one option read.
- Question with two option reads.
- Question with three option reads.
- Question with all four option reads.
- Question with no reads (existing zero-read coverage retained).
- Mixture of complete, partial and missing questions.
- Review routing with partial reads.
- Duplicate question+option read.
- Unexpected option identifier (`E`).
- Unexpected question identifier (question 26).
- Invalid read state.
- Missing read state.
- Review-state read without a review item.
- Non-array reads.
- Missing adjudicated truth.

The partial-read tests assert exact numerators and denominators, not just percentages. A one-read question contributes 1 correct mark out of 4, a two-read question 2 out of 4, a three-read question 3 out of 4, and a four-read question 4 out of 4. Missing marks are never counted as correct.

The scoring contract is documented in `tests/corpus/P2.10_PROCEDURE.md` and in the `scoreImage` comment block.

---

## 7. Synthetic end-to-end verification

A synthetic EVB-S25 page was generated directly from the shared `sheet-geometry` and `metadata-geometry` layout, without a browser, canvas dependency or new package:

- Allocate the A4 pixel buffer from `getPageDimensions()`.
- Compute the canonical `getOmrBubbleLayout()` bubble centres.
- Draw dark discs only for the adjudicated marked options.
- Run the actual `sampleQuestionsFromImage()` from `src/services/omr-reader.js`.
- Run the actual `readSheet()` routing/thresholding path.
- Pass the resulting read objects to the actual exported `scoreImage()`.

Results:

- Clean synthetic sheet: 100 marks in the denominator, 100 correct, 25 questions, 0 missing.
- Deliberately incomplete recognition (reads retained only for questions 1-20): 100 marks in the denominator, 80 correct, 5 missing questions, 80% accuracy, not 100%.

This exercises the real sampling and routing modules and the real scorer. It is still synthetic; it is not a browser, camera or physical-sheet validation.

---

## 8. Filesystem safety review

Reviewed the published `corpus-manifest.mjs` and `corpus-gate.mjs`:

- Corpus directory is resolved with `fs.realpathSync` and checked against the repository.
- `manifest.csv` is resolved with `fs.realpathSync`; its real path must remain inside the corpus.
- Every image path is lexically contained, resolved with `fs.realpathSync`, and rechecked inside the corpus.
- Symlink targets outside the corpus and symlinks into the repository are rejected.
- Symlinks to another location inside the corpus are permitted.
- Missing and dangling targets fail safely.
- The gate now re-resolves each image path with `resolveImagePath()` immediately before reading it, so a manifest filename swapped after validation cannot redirect the measurement read. A re-resolution failure throws `CORPUS_FILE_PATH` and aborts before the file is read.

### Time-of-check/time-of-use assessment

The validation-to-read swap of the manifest filename is closed by the read-time re-resolution. A residual race remains between the final `fs.realpathSync`/existence check and `fs.readFileSync`. A race-free POSIX implementation would open the file and validate the opened descriptor (for example via `/proc/self/fd`), but there is no portable Windows equivalent and the corpus is owner-controlled local storage. The residual window is therefore documented rather than expanding this stage into a platform-specific file-descriptor rewrite.

A Linux-only regression test validates a corpus, swaps an image to an outside symlink, and confirms re-resolution rejects it before measurement.

---

## 9. Files changed

Modified:

- `.gitignore` - removed the incorrect ignore entry for the documented dataset assessment script.
- `tests/corpus/corpus-gate.mjs` - exported scorer validation/error codes, dynamic Playwright import, read-time image re-resolution, diagnostic failure.
- `tests/corpus/corpus-manifest.mjs` - exported `resolveImagePath`.
- `tests/corpus-gate-selftest.js` - required symlink mode, five individual symlink pass reports, TOCTOU regression, partial-read and malformed-record scoring tests, synthetic EVB-S25 integration tests.
- `tests/corpus/P2.10_PROCEDURE.md` - documented scoring and measurement contract.

Added:

- `scripts/assess-education-dataset.mjs` - tracked the documented, test-referenced assessment script so a clean checkout can run the complete suite.
- `.github/workflows/p2-10-corpus-safety.yml` - Ubuntu Node 20 corpus safety workflow with required-symlink confirmation and `scripts/**` path trigger.
- `STAGE_B3_3_CROSS_PLATFORM_VERIFICATION_REPORT.md` - this report.

No application source under `src/` was changed. No dependency was added. No schema or migration was added. No previous report was overwritten.

---

## 10. Verification results

### Windows host

| Command | Exit | Result |
|---|---:|---|
| `node tests/corpus-gate-selftest.js` | 0 | **217 assertions passed**; symlink tests skipped because Windows file-symlink creation returned `EPERM`. |
| `npm test` | 0 | **85 suites / 4,450 assertions**, 0 failures (corpus suite 217). |
| `npm run lint` | 0 | 0 errors, 0 warnings. |
| `npm run check` | 0 | 131 modules resolve; 7 bare imports declared; 7 runtime dependencies used. |
| `npm run build` | 0 | Vite built 520 modules; 64 service-worker files, ~3,045 KB; pre-existing chunk-size warning only. |
| `git diff --check` | 0 | PASS; CRLF conversion warnings only. |

### Linux host (temporary WSL1 Ubuntu 24.04.3, Node.js 22.14.0)

| Command | Exit | Result |
|---|---:|---|
| `ZEDU_REQUIRE_SYMLINK_TESTS=1 node tests/corpus-gate-selftest.js` | 0 | **231 assertions passed**; all five required symlink tests reported individual `SYMLINK PASS` lines; TOCTOU regression also passed. |
| `node tests/run-tests.mjs` (npm test equivalent) | 0 | **85 suites / 4,459 assertions**, 0 failures (corpus suite 230 in non-required mode; the five symlink tests still ran because the host supports symlinks). |
| `npm run lint` | 0 | 0 errors, 0 warnings. |
| `npm run check` | 0 | 131 modules resolve; 7 bare imports declared; 7 runtime dependencies used. |
| `npm run build` | 0 | Vite built 520 modules; 64 service-worker files, ~3,045 KB; pre-existing chunk-size warning only. |

Local Linux dependency installation used `npm ci --ignore-scripts` because only the test/build JavaScript path was needed in the temporary environment; the permanent workflow uses normal `npm ci`. The full suite, lint, module checks and build all passed under that install.

The Windows and Linux totals differ because some existing suites are platform-dependent (for example `demo-school-seed` reports 397 assertions on Windows and 393 on Linux) and the corpus suite's required-mode execution-count assertion is Linux-only. These are pre-existing platform count differences, not failures.

### GitHub Actions (Ubuntu, Node 20)

| Run | Result |
|---|---|
| `https://github.com/onlinezubair2/zedu/actions/runs/49128968387` | **success**; required corpus self-test passed with all five `SYMLINK PASS` lines, the five-line confirmation step passed, and the complete suite, lint, module checks and build passed. |

The successful CI full-suite log contains **85 suites / 4,464 assertions**, 0 failures. The CI corpus suite reports 231 assertions. A non-failing annotation notes that `actions/checkout@v4` and `actions/setup-node@v4` currently run on a forced Node 24 action runtime; the project's test/build Node runtime is the requested Node 20.

---

## 11. Remaining limitations

- **Node 20 action-runtime warning.** GitHub reports that the v4 checkout/setup actions target Node 20 but are being forced to run on Node 24. This is a non-failing action-runtime warning, not a project test failure; the project code itself runs on Node 20 in CI and passed.
- **Temporary Linux host removed.** The WSL1 environment was used for verification and then unregistered; the durable cross-platform protection is the new workflow. The evidence is the recorded output above, not a retained environment.
- **Residual TOCTOU window.** Re-resolution immediately before reading closes the practical manifest-filename swap, but a very small path-based race remains between the final real-path check and `fs.readFileSync`. A descriptor-based solution would be platform-specific and outside this bounded stage.
- **No physical validation.** The synthetic EVB-S25 exercise uses the real sampling/routing/scoring modules but is not a camera, browser or physical-sheet run. P2.10 physical validation remains absent.
- **No browser OMR run.** Recognition algorithms, thresholds, confidence rules and review routing were not changed and were not exercised through Chromium.
- **EVB-S25 / A-D contract.** The scorer remains fixed to 25 questions and four options, matching the existing P2.10 corpus contract.
- **Stricter malformed-output behaviour.** A future decoder that emits duplicate, unknown or invalid read records will now fail the image measurement rather than being silently tolerated. This is intentional.
- **Windows symlink tests still skip locally.** Windows file symlinks remain unavailable without elevated/developer-mode privileges; the permanent verification path is Ubuntu CI.

---

## 12. Explicit non-actions

- No real photographs or personal data were collected, copied, opened, processed or tested.
- No physical corpus collection was started.
- No real-data corpus gate or browser recognition run was executed.
- No OMR recognition algorithm, threshold, confidence rule or review-routing change was made.
- No corpus composition, copier rule, labeller rule or adjudication rule was changed.
- No schema migration or new dependency was added.
- No P3.5 or M3 implementation was started.
- No unrelated application feature or refactor was performed.
- No commit or push was performed during verification. After explicit user authorisation, the completed B3.3 work was committed and pushed in `58be0f4`, `29f1615` and `5861aff`.
- No pull, fetch, reset, clean, checkout, stash, rebase or amend was performed.
- No previous report was overwritten.
- No pre-existing user file was deleted; only temporary files created by this stage were removed.

---

## 13. Final classification

`B3.3 PASS — CROSS-PLATFORM CONTROLS VERIFIED`

All five symlink tests were executed and passed on Linux; the permanent workflow and required-symlink mode are in place; scoring edge cases and malformed-output handling are verified; synthetic recognition-to-scoring integration is verified; and the B3.2 publication timeline discrepancy is recorded without rewriting history. The residual limitations above do not constitute a safety or measurement defect under the documented local threat model. Physical P2.10 validation and collection remain unauthorised and incomplete.
