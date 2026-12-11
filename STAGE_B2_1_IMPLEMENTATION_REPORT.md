# STAGE B2.1 - Single-Copier Enforcement Report

**Repository:** `onlinezubair2/zedu`
**Local root:** `D:\REA cloned apps\evalBee v2`
**Baseline:** `main` at `2f9fa2010f84fba179e16e1286ddcd05e22782c6`
**Scope:** P2.10 single-copier requirement only
**Status:** Implemented and synthetically verified
**Not claimed:** P2.10 physical validation, P3.5 completion, M3 release, or owner acceptance
**Git:** No commit or push

---

## 1. Controlling requirement inspected

- `06-phase-2-sheet-recognition.md` §6.10: ten photocopies of printed sheets from **one copier**.
- `DECISIONS.md` D-028: P2.10 collects 10 photocopies and 10 tilted captures.

The previous Stage B2 manifest and gate did not machine-enforce the single-copier condition. Stage B2.1 corrects only that gap.

---

## 2. Files changed

| File | Change |
|---|---|
| `tests/corpus/corpus-manifest.mjs` | Added dedicated `copier` manifest column; require non-empty copier on every `degraded-photocopy` row; reject multiple copier identifiers; expose copier count in validation stats. |
| `tests/corpus-gate-selftest.js` | Added `copier` values to synthetic rows and four new test groups: missing copier, multiple copiers, one-copier success, and explicit single-copier valid corpus. |
| `tests/corpus/P2.10_PROCEDURE.md` | Documented copier identification, recording, and the one-copier rule. |
| `PROGRESS.md` | Recorded Stage B2.1 and current 85-suite / 4,277-assertion gate. |
| `Work_Log.md` | Appended Session 76. |
| `README.md` | Updated current counts and P2.10 copier status. |
| `docs/CHECKS.md` | Updated counts and corpus-gate assertion row to 44. |
| `STAGE_B2_1_IMPLEMENTATION_REPORT.md` | This report. |

No OMR algorithm, threshold, recognition rule, application feature, schema, or unrelated corpus requirement was changed.

---

## 3. Copier implementation

### Manifest

`copier` is now a dedicated column. It is required for every `degraded-photocopy` record and is not required for core or tilted captures.

### Gate enforcement

`validateCorpus` now:

- requires a non-empty copier identifier on every photocopy row;
- rejects any missing identifier with `CORPUS_COPIER_MISSING`;
- verifies all ten photocopy rows identify exactly one copier;
- rejects multiple identifiers with `CORPUS_COPIER_MULTIPLE`;
- continues enforcing exactly 10 photocopies, 10 tilted captures, 40 core photographs, coverage, labels, adjudication, SHA-256, and external storage.

The `printer` field is not treated as a copier substitute.

### Procedure

`tests/corpus/P2.10_PROCEDURE.md` now explains:

- identify the physical copier with an anonymised asset/inventory code, room identifier, or other stable non-personal label;
- record it in the `copier` column for every photocopy row;
- all ten photocopies must use the same copier;
- missing or multiple identifiers fail the gate.

---

## 4. Test coverage added

| Test | Expected result |
|---|---|
| Missing copier identifier | Rejected with `CORPUS_COPIER_MISSING` |
| Multiple copier identifiers | Rejected with `CORPUS_COPIER_MULTIPLE` |
| All ten photocopies from one copier | Passes; stats report 10 photocopies and one copier |
| Otherwise-valid corpus with explicit copier | Passes |
| Existing valid synthetic corpus | Still passes |

No real photographs are used. All fixtures are synthetic placeholder files in the OS temp directory.

---

## 5. Verification results

### Focused corpus-gate tests

```powershell
node tests/corpus-gate-selftest.js
```

Result: **44 assertions passed**.

### Full test suite

```powershell
npm test
```

Result:

```text
exit=0 suites=85 assertions=4277
PASS tests/corpus-gate-selftest.js (44 assertions)
```

### Lint

```powershell
npm run lint
```

Result: **0 errors, 0 warnings**.

### Module check

```powershell
npm run check
```

Result: **131 modules resolve; 7 bare imports declared; 7 runtime deps used**.

### Build

```powershell
npm run build
```

Result: **PASS**. Vite transformed 520 modules; service worker cached 64 files (~3,045 KB). The pre-existing chunk-size warning remains.

### Diff check

```powershell
git diff --check
```

Result: **PASS**, with line-ending warnings only.

---

## 6. Remaining limitations

- No real physical corpus exists; P2.10 is not complete.
- The gate enforces a single recorded copier identifier, but cannot independently prove that all photocopies came from the same physical machine.
- Copier identity is self-declared through the manifest; the owner/institution must record it honestly.
- Consent, access, retention, deletion, and backup policy for the external corpus remain owner/institution decisions.
- P2.10 accuracy, silent-error, and review-route measurements have not been run against real photographs.

---

## 7. Final working-tree state

- **Staged files:** none.
- **Modified tracked:** `.gitignore`, `PROGRESS.md`, `README.md`, `Work_Log.md`, `docs/CHECKS.md`, `tests/corpus/P2.10_PROCEDURE.md`, `tests/corpus/PHYSICAL_VALIDATION_STEPS.md`, `tests/corpus/corpus-gate.mjs`.
- **New untracked:** `tests/corpus/corpus-manifest.mjs`, `tests/corpus-gate-selftest.js`, `STAGE_B2_IMPLEMENTATION_REPORT.md`, `STAGE_B2_1_IMPLEMENTATION_REPORT.md`, plus preserved earlier audit reports.
- **Commit / push:** none.

---

## 8. Classification

| Classification | Status |
|---|---|
| Implemented | Yes |
| Automated-verified | Yes: 44 focused assertions; full 85 suites / 4,277 assertions; lint; check; build |
| Real-world-verified | No |
| Owner-accepted | No |

**Final conclusion:** The P2.10 single-copier requirement is enforced in the manifest, gate, procedure, and synthetic tests. Physical P2.10 validation remains incomplete. No commit or push occurred.
