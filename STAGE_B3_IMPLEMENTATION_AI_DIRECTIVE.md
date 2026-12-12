# Stage B3 — Implementation AI Directive (P2.10)

**Repository:** onlinezubair2/zedu  
**Working branch:** stage-b3-p210-collection-readiness  
**Current PR:** Draft PR #1 — Stage B3: P2.10 physical corpus collection readiness  
**Work item:** P2.10  
**Scope:** Software-side readiness and measurement-integrity work only.

> Continue from this branch. Do not recreate Stage B2/B2.1. Inspect the current code before editing. Use the exact identifiers and specification references below. Make the smallest evidence-backed changes, add regression tests, run checks, and update project records. No physical validation or owner approval may be claimed without the corresponding real evidence.

---

## 1. Required reading order

1. PROGRESS.md — §1 Status Snapshot, P2.10 Work Item Board row, latest session records. This is the status source of truth.
2. README.md §5 — Definition of Done.
3. 06-phase-2-sheet-recognition.md §6.10, Table 23a — controlling P2.10 specification.
4. DECISIONS.md D-028 — corpus composition, physical evidence, thresholds, privacy, P3.5 dependency.
5. DECISIONS.md D-049 — provisional Phase 3 parameters; corpus-driven changes require a decision record and Appendix A update.
6. DECISIONS.md D-050 and D-051 — completed ArUco and OMR-grid blockers; do not reopen without new reproducible evidence.
7. tests/corpus/P2.10_PROCEDURE.md — corrected operational corpus contract.
8. STAGE_B2_IMPLEMENTATION_REPORT.md and STAGE_B2_1_IMPLEMENTATION_REPORT.md — completed work and known limitations.
9. STAGE_B3_COLLECTION_READINESS.md — owner-controlled collection and privacy boundaries.
10. scripts/prepare-p210-corpus.ps1 — guarded external-directory setup helper.
11. tests/corpus/corpus-manifest.mjs, tests/corpus/corpus-gate.mjs, tests/corpus-gate-selftest.js — validator, measurement runner, synthetic regression suite.
12. package.json — existing verification scripts.

If records conflict, do not silently reconcile them. PROGRESS.md controls current status; plan/ controls programme specification. Record unresolved conflicts.

## 2. Binding P2.10 requirements

### 2.1 Physical corpus — §6.10 / D-028

| Category | Required physical photographs |
|---|---:|
| core | 40 |
| degraded-photocopy | 10 |
| degraded-tilted | 10 |
| Total | 60 |

The 40 core images cover five anonymised students × two phones × two lighting conditions × two writing instruments. Across core, include at least two printers and two paper stocks. Every student × phone × lighting × instrument combination must be present. All ten photocopies must come from one physical copier. All ten tilted handheld captures must exercise 15°–30° tilt, perspective, and curl.

These must be actual printed, filled, physically photographed sheets. Synthetic fixtures, generated PDFs, digital screenshots, and simulated captures are not P2.10 evidence.

### 2.2 Ground truth and privacy

Two people label each image independently. A disagreement requires a third-person adjudicator. adjudicatedTruth is the gate truth.

The manifest and images stay outside the repository checkout. Use anonymised codes only. No names, roll numbers, faces, email addresses, phone numbers, or direct identifiers may enter the corpus or committed artefacts. Consent, access, retention, deletion, and backup are owner/institution decisions; software must not claim to approve them.

### 2.3 Metrics

- Per-mark accuracy >= 98%.
- Silent-error rate among auto-accepted marks <= 0.5%.
- Review-route rate reported separately for core and degraded cohorts.

The review-route rate has no pass threshold in D-028. Report it; do not invent a threshold. See §6.10, D-028, and tests/corpus/P2.10_PROCEDURE.md §§1, 5, 6.

A valid corpus is a prerequisite to measurement. Invalid or incomplete corpus validation must stop before image decoding.

---

## 3. Existing code contract — preserve names and meanings

### 3.1 tests/corpus/corpus-manifest.mjs

Preserve these exports:

- MANIFEST_FILENAME
- CORE_TOTAL
- DEGRADED_TOTAL
- DEGRADED_PHOTOCOPY_TOTAL
- DEGRADED_TILTED_TOTAL
- CORE_STUDENTS
- CORE_PHONES
- CORE_LIGHTING
- CORE_INSTRUMENTS
- CORE_PRINTERS
- CORE_PAPERS
- CATEGORY_CORE
- CATEGORY_DEGRADED_PHOTOCOPY
- CATEGORY_DEGRADED_TILTED
- CORPUS_CATEGORIES
- MANIFEST_COLUMNS
- CorpusValidationError
- isInsideRepository(repoRoot, target)
- resolveCorpusDir({ repoRoot, corpusDir, env })
- parseCsv(text)
- validateCorpus({ corpusDir, repoRoot })

The current MANIFEST_COLUMNS order is:
file,sha256,category,studentId,phone,os,lighting,instrument,printer,paper,copier,capturePath,labellerA,labellerB,labellerATruth,labellerBTruth,adjudicator,adjudicatedTruth

validateCorpus() returns { ok, errors, stats, rows, manifestPath, manifestHash }. Preserve this shape or make only a backward-compatible, tested extension.

Preserve existing validation codes and semantics, including:
CORPUS_DIR_REQUIRED, CORPUS_DIR_MISSING, CORPUS_DIR_INSIDE_REPO, CORPUS_DIR_NOT_DIRECTORY, MANIFEST_MISSING, MANIFEST_COLUMNS, MANIFEST_ROW_INCOMPLETE, CORPUS_CATEGORY, CORPUS_METADATA, CORPUS_FILE_TYPE, CORPUS_DUPLICATE, CORPUS_CHECKSUM_FORMAT, CORPUS_CHECKSUM, CORPUS_FILE_PATH, CORPUS_FILE_MISSING, CORPUS_LABELLING, CORPUS_ADJUDICATION, CORPUS_COUNT, CORPUS_COVERAGE, CORPUS_COPIER_MISSING, CORPUS_COPIER_MULTIPLE.

The Stage B2.1 copier rule is already implemented: each degraded-photocopy row requires copier; all ten rows must identify exactly one copier. printer is not a copier substitute. Do not weaken or duplicate this control.

### 3.2 tests/corpus/corpus-gate.mjs

Preserve these current names unless a demonstrated defect requires a targeted refactor:

- here
- root
- ACCURACY_TARGET
- SILENT_TARGET
- fail(msg)
- corpusArg(argv)
- validation
- corpusDir
- rows
- images
- rowByFile
- perImageAnswers
- startVite()
- main()
- scoreImage(file, res, truth)
- markTotal
- markCorrect
- autoAccepted
- autoSilent
- reviewed
- categoryTotals

The browser measurement must continue to use the app's real modules:
- /src/services/omr-reader.js
- /src/services/standard-sheets.js
- /src/services/scan-decoder.js
- /src/services/qr-decode.js

Do not replace the production recognition path with a parallel mark classifier.

### 3.3 Path and command contract

- Environment variable: ZEDU_CORPUS_DIR
- CLI option: --corpus
- Package command: npm run corpus-gate

The resolved path must be outside the repository, including after symlink resolution. No default in-repository corpus path. Fail closed on missing or invalid data.

### 3.4 Stage B3 files already added

- STAGE_B3_COLLECTION_READINESS.md — collection requirements and owner/institution controls.
- scripts/prepare-p210-corpus.ps1 — PowerShell 7 helper that creates only a new empty external directory and header-only manifest after owner confirmations. It does not collect, import, label, inspect, or upload images.

Do not add real corpus data, fake student identities, fake truth labels, or placeholder image files to Git.

---

## 4. Implementation work — execute in order

### Task A — Baseline and branch safety

1. Confirm branch stage-b3-p210-collection-readiness.
2. Inspect git status, git log, and diff against main.
3. Do not reset, rebase, force-push, merge, or overwrite existing Stage B3 commits.
4. Record baseline and current commit SHAs in the implementation report.

### Task B — Review the PowerShell helper

Review scripts/prepare-p210-corpus.ps1 under PowerShell 7 using safe temporary directories.

Verify:
- declining any owner confirmation stops before creating the corpus directory;
- a new external empty directory receives only header-only manifest.csv;
- a target resolving inside the repository is rejected;
- a symlink/junction resolving inside the repository is rejected;
- non-empty targets are not overwritten;
- existing manifest.csv is not overwritten;
- no image, truth row, or synthetic corpus data is generated;
- failures return non-zero and do not leave a newly created unsafe directory behind.

Use Pester only if already installed. Otherwise provide a repeatable manual PowerShell verification procedure; do not add a dependency just for this helper. Never claim execution without actual PowerShell output.

### Task C — Audit measurement integrity in corpus-gate.mjs

Inspect scoreImage() and main() against §6.10 and P2.10_PROCEDURE.md.

Prove with regression tests:

1. Every one of the 60 validated manifest rows is accounted for in measurement output.
2. A failed image decode, missing reads, missing questions/options, or incomplete mark set cannot disappear from the denominator and still produce PASS.
3. Each adjudicated answer is compared against the correct question and option identifiers from the production OMR modules.
4. The meaning of "-" (unattempted) agrees with P2.10_PROCEDURE.md §4 and the actual sheet template.
5. markTotal, markCorrect, autoAccepted, autoSilent, and reviewed have explicit tested denominator semantics.
6. A review-routed mark is not counted as auto-accepted or as a silent auto-accept error.
7. An auto-accepted wrong mark increments autoSilent and reduces accuracy.
8. An auto-accepted correct mark increments autoAccepted and markCorrect.
9. An image with no measurable marks is a measurement failure, not silently omitted.
10. Overall and cohort totals reconcile mathematically with per-image results.

Trace the real structures: reads, reviewItems, questionId, option, state, and adjudicatedTruth. Do not assume current behaviour is correct merely because manifest validation passes.

Fix only demonstrated defects with the smallest compatible change. Do not change OMR thresholds, classification rules, src/services/omr-reader.js, src/services/scan-decoder.js, or recognition behaviour under this directive. A recognition change requires separate scope and a decision.

### Task D — Report cohort metrics correctly

Report all of:
- validation.manifestHash;
- image counts total/core/degraded-photocopy/degraded-tilted;
- total marks, correct marks, accuracy;
- autoAccepted, autoSilent, silent-error rate;
- reviewed and review-route rate;
- core review-route rate;
- combined degraded review-route rate (degraded-photocopy + degraded-tilted);
- per-category review-route rate and accuracy/silent metrics where denominators are non-zero;
- numerator and denominator counts for every percentage.

The current categoryTotals map reports individual categories. Preserve those details and add combined degraded aggregation if absent. Do not equate degraded with one component category.

Use existing metric variables or a documented, tested extension. Review-route rate is descriptive and has no pass threshold. The pass gate remains corpus validity plus ACCURACY_TARGET = 0.98 and SILENT_TARGET = 0.005, with complete measurement.

### Task E — Reproducible report

If no durable report is currently produced, implement a machine-readable report in the external corpus directory only, provided it does not change the specification. Include:
- report schema/version;
- generated-at timestamp;
- validation.manifestHash and validation.stats;
- ACCURACY_TARGET and SILENT_TARGET;
- overall, core, combined degraded, and per-category metrics with numerators/denominators;
- per-image outcome containing filename and category only;
- final result and measurement errors.

Exclude raw images, truth strings, student codes, labeller IDs, personal data, and absolute private paths. Write atomically (temporary file then rename). Do not overwrite a prior report without a safe versioning strategy.

If this requires a new product/spec decision, stop and document the proposal instead of silently changing the contract. Prefer the smallest report that supports §6.10's requirement to record measurements with the manifest hash.

### Task F — Regression tests

Extend tests/corpus-gate-selftest.js and/or add a focused test using existing test conventions.

Keep every current Stage B2/B2.1 test green:
- one photograph rejected;
- insufficient corpus size rejected;
- missing core/degraded category rejected;
- missing coverage and mandatory metadata rejected;
- same labeller rejected;
- unadjudicated disagreement rejected;
- missing manifest and incomplete manifest rejected;
- checksum mismatch rejected;
- missing copier and multiple copiers rejected;
- all ten photocopies from one copier accepted;
- valid synthetic corpus accepted by validateCorpus();
- internal repository storage rejected;
- fixtures explicitly labelled synthetic, never physical.

Add measurement-integrity and cohort-aggregation tests for Tasks C and D. Synthetic data is permitted for software tests only and must never be described as P2.10 physical evidence.

### Task G — Project records

When implementation/verification is complete:

1. Update STAGE_B3_COLLECTION_READINESS.md only if verified instructions or behaviour changed.
2. Create STAGE_B3_IMPLEMENTATION_REPORT.md with scope, files, exact commands/results, limitations, and non-claims.
3. Update PROGRESS.md under its update protocol:
   - current work item and next action;
   - P2.10 remains in progress/blocked until real owner corpus and measurements exist;
   - P3.5 remains blocked by P2.10;
   - do not mark P2.10, P3.5, M2, or M3 complete/passed without specified evidence and formal acceptance.
4. Append a new Work_Log.md session entry; never rewrite prior history.
5. Update docs/CHECKS.md only if counts or check behaviour actually changed.
6. Add a DECISIONS.md record only for an actual architectural choice or specification deviation.
7. If a future corpus-driven parameter changes, update plan/appendix-a-parameter-reference.md and add a decision record per D-049. Do not calibrate from synthetic fixtures.

Use actual current command output for counts. Follow PROGRESS.md's command-result protocol (D-030).

---

## 5. Required verification

Run relevant commands after changes:

    node tests/corpus-gate-selftest.js
    npm test
    npm run lint
    npm run check
    npm run build
    git diff --check

Run any newly added test explicitly. Run npm run corpus-gate only when a complete, owner-approved real corpus exists at ZEDU_CORPUS_DIR. Without it, the expected fail-closed result is not a recognition measurement failure.

Record exact command, exit code, emitted suite/assertion/module counts, synthetic-versus-physical data type, and execution date. Do not report unrun commands as PASS or reuse old B2/B2.1 results as current verification.

---

## 6. Prohibited actions

Do not:
- collect, request, fabricate, or upload student photographs;
- represent synthetic data as physical evidence;
- commit images, manifest.csv, truth labels, or private storage paths;
- bypass validateCorpus() or npm run corpus-gate;
- weaken corpus counts, coverage, privacy, copier, SHA-256, labelling, or adjudication requirements;
- change ACCURACY_TARGET or SILENT_TARGET without formally approved specification change;
- calibrate Phase 3 parameters using synthetic data;
- start P3.5, P0.8, P4.3, Phase 5, Zedeco integration, or release sign-off;
- merge the draft PR or claim owner/institution approval;
- mark P2.10 complete before physical collection, valid manifest validation, real measurement, and owner review.

---

## 7. Definition of done for this implementation session

- [ ] Branch and baseline recorded.
- [ ] PowerShell helper reviewed; execution claims backed by actual PowerShell 7 output.
- [ ] corpus-gate.mjs audited for denominator completeness and measurement integrity.
- [ ] Measurement defects, if found, have regression tests and compatible fixes.
- [ ] Core and combined degraded review-route rates reported; per-category details retained.
- [ ] Durable external report implemented only if consistent with existing specification; otherwise proposal recorded as pending decision.
- [ ] Required checks have current results recorded.
- [ ] STAGE_B3_IMPLEMENTATION_REPORT.md, PROGRESS.md, and Work_Log.md updated consistently.
- [ ] No private or physical corpus data entered Git.
- [ ] P2.10 remains unverified until owner-controlled physical evidence exists.

**Do not confuse completion of this software directive with completion of P2.10.** The physical gate cannot pass without the real 60-photograph corpus in §6.10 and D-028.

## 8. Required handoff

Return:
1. branch and commit SHA;
2. files changed;
3. defects found and fixes;
4. exact verification commands/results;
5. synthetic-versus-physical evidence distinction;
6. blocked items and the owner/role needed;
7. next authorised action.

Do not ask the user to repeat information already in the repository. If an owner decision is required, ask one specific question and pause that owner-controlled step.
