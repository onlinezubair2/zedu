# STAGE B2 - P2.10 Procedure, Storage, Privacy and Corpus-Gate Correction

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Branch / HEAD:** `main` / `2f9fa2010f84fba179e16e1286ddcd05e22782c6`
**Stage:** B2 only
**Implementation status:** Implemented and synthetically verified
**Maximum permissible conclusion:** P2.10 procedure, storage safeguards, and automated corpus gate corrected and synthetically verified.
**Not claimed:** P2.10 physical validation, P3.5 completion, M3 release, P0.8 completion, or owner acceptance.

---

## 1. Repository baseline

| Item | Observed |
|---|---|
| Root | `D:/REA cloned apps/evalBee v2` |
| Branch | `main` |
| HEAD | `2f9fa2010f84fba179e16e1286ddcd05e22782c6` |
| Tracking | `origin/main` at the same SHA |
| Staged before work | None |
| Modified tracked before work | None |
| Existing untracked material preserved | `SESSION-2026-12-08.md`, `STAGE_1_2_OWNER_ANSWERS_AND_HISTORICAL_RECONSTRUCTION.md`, `STAGE_A_REQUIREMENTS_EVIDENCE_RECONCILIATION.md`, `Worked exam files/`, `zedeco-review-*` |
| Ignored local material preserved | Existing `.audit-output/`, `node_modules/`, `dist/`, `tmp-adm*`, credential/temp files, and other ignored artefacts |

No destructive Git operation, commit, push, pull, fetch, reset, clean, stash, checkout, rebase, or branch change was performed.

---

## 2. Initial working-tree state

The checkout was exactly at the Stage A baseline `2f9fa20`. There were no staged or modified tracked files. The untracked files listed above were present and preserved.

The controlling requirements were inspected directly in:

- `06-phase-2-sheet-recognition.md` §6.10
- `DECISIONS.md` D-028
- `13-review-remediation.md` §13.4
- Existing `tests/corpus/P2.10_PROCEDURE.md`
- Existing `tests/corpus/corpus-gate.mjs`
- Existing `tests/corpus/PHYSICAL_VALIDATION_STEPS.md`
- `.gitignore`

---

## 3. Files changed

### Added

- `tests/corpus/corpus-manifest.mjs` — pure corpus/manifest contract validation.
- `tests/corpus-gate-selftest.js` — 34 synthetic assertions covering the required rejection and valid-corpus cases.
- `STAGE_B2_IMPLEMENTATION_REPORT.md` — this report.

### Modified

- `tests/corpus/P2.10_PROCEDURE.md` — corrected full procedure.
- `tests/corpus/PHYSICAL_VALIDATION_STEPS.md` — marked superseded; weak instructions withdrawn.
- `tests/corpus/corpus-gate.mjs` — external-corpus contract validation before measurement; per-category reporting.
- `.gitignore` — secondary protection for in-repo corpus paths and root JPEGs.
- `PROGRESS.md` — Stage B2 session/status record; P2.10 physical collection remains open.
- `Work_Log.md` — Session 75 engineering entry.
- `README.md` — current counts and P2.10 correction status.
- `docs/CHECKS.md` — actual 85-suite / 4,267-assertion result and corpus-gate test row.

No application source, OMR algorithm, recognition threshold, schema, migration, scoring, ranking, route, or existing test contract was changed.

---

## 4. Requirements implemented

| Requirement | Implementation |
|---|---|
| Exactly 40 core photographs | `CORE_TOTAL = 40`; exact-count enforcement |
| Exactly 20 degraded photographs | 10 `degraded-photocopy` + 10 `degraded-tilted`; exact-count enforcement |
| Five anonymised students | Exact unique `studentId` count |
| Two phones, two lighting conditions, two instruments | Exact unique coverage enforcement |
| All core combinations | `studentId × phone × lighting × instrument` must cover 40 combinations |
| Two printers and two paper stocks | At least two unique printers and papers in the core set |
| Independent double labelling | Distinct `labellerA` / `labellerB`; both truth fields required |
| Third-person adjudication | `adjudicator` required when labeller truths differ; must differ from both labellers |
| Complete SHA-256 manifest | Required `manifest.csv`; lowercase SHA-256 per image; actual file hash recomputed |
| Missing/incomplete manifest rejected | Required columns and row completeness enforced |
| Missing metadata rejected | Phone, OS, lighting, instrument, printer, paper, capture path, labels and truth required |
| Invalid checksums rejected | Mismatch against actual file content fails |
| Duplicate rows/hashes rejected | Duplicate filenames or SHA-256 values fail |
| Corpus inside repository rejected | `resolveCorpusDir` rejects any path resolving inside the checkout, including symlink resolution |
| No machine-specific absolute paths | `ZEDU_CORPUS_DIR` or `--corpus`; docs use `<outside-repo-path>` |
| Fail closed | No config, missing directory, inside-repo path, or invalid manifest stops before measurement |
| No real photographs in tests | Synthetic placeholder files in the OS temp directory |
| Accuracy cannot override corpus validity | Gate validates complete corpus first, then measures |

---

## 5. Requirement-to-code-to-test traceability

| Requirement | Code | Test |
|---|---|---|
| 40 core + 20 degraded exact counts | `tests/corpus/corpus-manifest.mjs` `validateCorpus` | `one photograph is rejected`; `insufficient total corpus size is rejected`; `missing core category is rejected`; `missing degraded category is rejected` |
| Coverage | `validateCorpus` unique sets and combinations | `missing required coverage is rejected` |
| Mandatory metadata | `REQUIRED_COLUMNS`, metadata checks | `missing mandatory metadata is rejected` |
| Independent labellers | labeller comparison | `single labelling is rejected` |
| Third-person adjudication | disagreement/adjudicator check | `unadjudicated disagreement is rejected` |
| Manifest presence and columns | `MANIFEST_FILENAME`, header validation | `missing manifest is rejected`; `incomplete manifest is rejected` |
| SHA-256 integrity | `hashFile`, checksum comparison | `checksum mismatch is rejected` |
| External storage | `resolveCorpusDir`, `isInsideRepository` | `internal repository storage is rejected`; `missing corpus configuration is rejected` |
| Valid synthetic corpus | `validateCorpus` | `a valid synthetic corpus passes validation` |
| No real photos in tests | synthetic fixture writer | `automated fixtures are synthetic, not real photographs` |

---

## 6. Focused test results

Command:

```powershell
node tests/corpus-gate-selftest.js
```

Result:

```text
34 assertions passed
```

Coverage includes:

- one photograph rejected;
- insufficient total corpus rejected;
- missing core/degraded categories rejected;
- missing required coverage rejected;
- missing metadata rejected;
- single labelling rejected;
- unadjudicated disagreement rejected;
- missing/incomplete manifest rejected;
- checksum mismatch rejected;
- inside-repository storage rejected;
- valid synthetic corpus passes;
- synthetic fixtures confirmed;
- missing corpus configuration rejected.

---

## 7. Full test results

Command:

```powershell
npm test
```

Result:

```text
exit=0 suites=85 assertions=4267
PASS tests/corpus-gate-selftest.js (34 assertions)
```

All existing suites remain passing. No assertion count was reduced.

---

## 8. Lint results

Command:

```powershell
npm run lint
```

Result: **0 errors, 0 warnings** (`eslint src`).

---

## 9. Build results

Command:

```powershell
npm run build
```

Result: **PASS**. Vite transformed 520 modules; service worker cached 64 files (~3,045 KB). The pre-existing chunk-size warning remains; it is not new.

Additional static check:

```powershell
npm run check
```

Result: **131 modules resolve; 7 bare imports declared; 7 runtime deps used**.

Fail-closed check:

```powershell
npm run corpus-gate
```

Result: **exit 1**, `CORPUS_DIR_REQUIRED`; no recognition measurement was run. This is the intended fail-closed behaviour when no external corpus is configured.

---

## 10. Privacy and storage safeguards

- Real photographs and `manifest.csv` must live outside the repository checkout.
- The gate requires `ZEDU_CORPUS_DIR` or `--corpus`; it does not assume a machine-specific path.
- A corpus path inside the repository is rejected before file access, including after symlink resolution.
- `.gitignore` now covers `tests/corpus/images/`, `tests/corpus/private/`, `tests/corpus/manifest.csv`, and root corpus JPEGs as **secondary** protection only.
- The primary safety is the fail-closed external-path validation, not `.gitignore`.
- Tests use only small synthetic text placeholders with image extensions; no real photographs, student names, rolls, faces, or private metadata are created or committed.
- Student identifiers must be short anonymised codes; obvious name/roll-shaped values are rejected by pattern. This is not a semantic privacy proof.
- No private corpus data entered the repository during this stage.

Unresolved privacy policy questions remain for the owner/institution: consent, access control, retention, deletion procedure, and backup of the external corpus.

---

## 11. Remaining ambiguities

1. **One copier for degraded photocopies.** `06` §6.10 says photocopies come from one copier. The manifest has `printer` but no dedicated `copier` field. The gate currently does not machine-enforce a single copier. Owner approval is needed if a `copier` field or a stricter interpretation is required.
2. **Semantic anonymisation.** The gate can reject obvious non-code identifiers, but cannot prove that a short code was not derived from a real roll number.
3. **Labeller independence.** Distinct identifiers are enforced, but the gate cannot prove that the two people worked independently.
4. **Capture-path values.** The gate accepts `ImageCapture`, `input capture`, or `input-capture`; other spellings are rejected. If the owner needs additional supported labels, that must be specified.
5. **No physical corpus.** The gate is ready for a real corpus, but no real photographs have been collected.

---

## 12. Owner decisions still required

- Approve the corrected procedure and external-storage arrangement before any real collection.
- Decide whether degraded photocopies need a dedicated `copier` manifest field.
- Define consent, access, retention, deletion, and backup policy for the external corpus.
- Authorize Stage B3 / P2.10 physical collection.
- Keep P0.8, P3.5, P4.3, multiple-institution, Zedeco integration, and release work outside this stage.

---

## 13. Final working-tree state

- **Staged files:** none.
- **Modified tracked:** `.gitignore`, `tests/corpus/P2.10_PROCEDURE.md`, `tests/corpus/PHYSICAL_VALIDATION_STEPS.md`, `tests/corpus/corpus-gate.mjs`, `PROGRESS.md`, `Work_Log.md`, `README.md`, `docs/CHECKS.md`.
- **Untracked new files:** `tests/corpus/corpus-manifest.mjs`, `tests/corpus-gate-selftest.js`, `STAGE_B2_IMPLEMENTATION_REPORT.md`.
- **Preserved existing untracked/ignored material:** unchanged.
- **Commit / push:** none.

---

## 14. Verification classification

| Classification | Status |
|---|---|
| Implemented | Yes: procedure, external-storage guards, manifest validation, gate enforcement, tests |
| Automated-verified | Yes: 34 focused assertions; full suite 85 suites / 4,267 assertions; lint; check; build |
| Real-world-verified | No: no physical corpus, no printed/filled/photographed sheets |
| Owner-accepted | No: Stage B2 report awaiting Master Mind/owner review |

**Final conclusion:** P2.10 procedure, storage safeguards, and automated corpus gate corrected and synthetically verified. Physical P2.10 validation is not complete.
