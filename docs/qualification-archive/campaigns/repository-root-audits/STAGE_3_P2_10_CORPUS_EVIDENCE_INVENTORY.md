# Stage 3 P2.10 Corpus Evidence Inventory

**Audit date:** 2026-12-15
**Repository:** `D:\REA cloned apps\evalBee v2`
**Baseline:** `d7a5ebff1bd004b2481164375dcff4b3953c75d9`
**Mode:** Read-only inventory. Files were inspected and hashed where noted; no file was moved, edited, copied into the repository, or committed.

## 1. Classification rules

| Code | Meaning | P2.10 use |
|---|---|---|
| `PHYSICAL` | Printed, student-filled, photographed sheet with capture/custody provenance and independent labels | Eligible only after full manifest and provenance acceptance |
| `SYNTHETIC` | Programmatically generated test fixture, simulation, or synthetic governance record | Never physical evidence |
| `DIGITAL-GENERATED` | PDF/PNG/spreadsheet/output generated from digital sources | Never physical evidence |
| `LEGACY` | Old ad-hoc asset, label fragment, or example with no P2.10 manifest or provenance | Not usable |
| `ABSENT` | Required evidence or location is missing | Blocks P2.10 |

A file is not physical-validation evidence merely because it depicts a bubble sheet, has a `.png` extension, or is stored in a corpus-like directory.

## 2. Summary

| Evidence class | Count | Bytes | P2.10 usable |
|---|---:|---:|---|
| Genuine physical-validation photographs | 0 | 0 | None |
| Genuine physical manifests | 0 | 0 | None |
| Genuine physical labels/adjudications | 0 | 0 | None |
| Synthetic corpus images | 60 | 719,857 total for corpus directory | No |
| Synthetic governance records | 13 | Included in 820,335 total synthetic area | No |
| Digital-generated worked-exam files | 37 | 15,226,673 | No |
| Legacy/example corpus assets | 4 | 1,021,173 for the four listed files | No |
| Required external physical corpus | 0 | 0 | Missing |

**Bottom line:** the inventory contains **zero genuine physical-validation photographs, zero physical manifests, zero physical labels, and zero physical provenance reviews**. The 60 required physical slots are entirely unfilled.

## 3. Genuine physical-validation evidence

### 3.1 Photographs

| Required set | Required | Present | Missing |
|---|---:|---:|---:|
| Core | 40 | 0 | 40 |
| Degraded photocopy | 10 | 0 | 10 |
| Degraded tilted | 10 | 0 | 10 |
| **Total** | **60** | **0** | **60** |

No printed, student-filled, photographed sheet was found in the repository or in any configured external corpus location.

### 3.2 Physical manifest

- `tests/corpus/manifest.csv`: **absent**.
- External `manifest.csv` referenced by `ZEDU_CORPUS_DIR`: **not configured**.
- Physical image SHA-256 entries: **0**.
- Physical category rows: **0**.
- Physical labeller rows: **0**.
- Physical adjudicated truth rows: **0**.

### 3.3 Physical labels and adjudication

No independent physical-sheet labeller records, adjudicator records, or adjudicated truth files were found.

### 3.4 Physical provenance and authorization

| Item | Present | Status |
|---|---|---|
| Capture/custody evidence | No | `ABSENT` |
| Device/instrument records | No | `ABSENT` |
| Printing/copying records | No | `ABSENT` |
| Independent provenance review | No | `ABSENT` |
| Institutional approvals OD-01 to OD-13 | No | All `OPEN` |
| Signed institutional authorization | No | `PENDING` |
| Production trust anchor | Not verified | `ABSENT/UNAVAILABLE` |

## 4. Synthetic corpus and synthetic governance

### 4.1 Synthetic corpus

Path: `tests/corpus/synthetic-governance/corpus/`

| Item | Value |
|---|---|
| Files in directory | 61 (60 images + `manifest.csv`) |
| Directory size | 719,857 bytes |
| Manifest SHA-256 | `7bfcda756eefcac9fafd0e22414bc3075ce4732260b4b4b460c69b1cf551ac2d` |
| Rows | 60 |
| Core / photocopy / tilted | 40 / 10 / 10 |
| Distinct files | 60 |
| Distinct SHA-256 values | 60 |
| Image hashes matching manifest | 60 of 60 |
| Evidence class | `synthetic_test` |
| Synthetic marker | Present in fixture design |
| P2.10 usable | No |

The synthetic corpus is internally consistent, but it is explicitly a test fixture. Its manifest declares `synthetic_test`, not `physical_validation`. The production gate also rejects it because it is inside the repository and because the fixtures are in the synthetic fingerprint registry.

### 4.2 Synthetic governance

Path: `tests/corpus/synthetic-governance/`

| Item | Value |
|---|---|
| Total files in synthetic area | 81 |
| Total size | 820,335 bytes |
| Synthetic governance records (`SIM_*.md`) | 13 |
| Fingerprint registry hashes | 60 |
| Corpus rows | 60 |
| P2.10 usable | No |

The 13 `SIM_*` records are fictional institutional, ethics, privacy, custody, IT, retention, incident, labeller, consent, withdrawal, final-release, and owner-decision records. They carry the synthetic notice and cannot satisfy any real approval requirement. The production gate rejects synthetic governance records placed in a corpus directory.

### 4.3 Synthetic controls observed

The production gate and manifest validator include controls that reject:

- `CORPUS_DIR_INSIDE_REPO`.
- `CORPUS_EVIDENCE_CLASS_SYNTHETIC`.
- `CORPUS_EVIDENCE_CLASS_MIXED`.
- `CORPUS_SYNTHETIC_FIXTURE`.
- `CORPUS_SYNTHETIC_MARKER`.
- `CORPUS_SYNTHETIC_GOVERNANCE_RECORD`.
- `CORPUS_IMAGE_TOO_SMALL`.

These controls make the synthetic corpus useful for testing, but they do not convert it into physical evidence.

## 5. Digital-generated worked-exam files

Path: `Worked exam files/`

| Item | Value |
|---|---|
| Files | 37 |
| Total size | 15,226,673 bytes |
| PDFs | 15 |
| PNGs | 15 |
| Support files | 7 |
| Student count | 15 |
| Question count | 50 |
| Provenance | Generated from digital template/source material |
| Physical capture evidence | None |
| Independent physical labels | None |
| P2.10 usable | No |

Support files include:

- `answer_key.xlsx`
- `blank_300dpi.png`
- `build_workbooks_zedu.py`
- `expected_marks_ground_truth.csv`
- `generate_sheets_zedu.py`
- `student_results.xlsx`
- `verification_report.txt`

The generator script creates raster sheets from a PDF template and fills answer fields programmatically. The `verification_report.txt` records digital consistency checks, not physical capture validity. The ground-truth CSV contains apparent student names and numeric roll-like identifiers; those values are not reproduced here and must not be copied, committed, or introduced into a corpus.

The pack is a 50-question digital exercise, not the 25-question EVB-S25 P2.10 instrument. It is untracked, local-only, and not covered by a `.gitignore` rule in the inspected configuration. It must not be staged or treated as physical evidence.

## 6. Legacy and example corpus assets

These files are in `tests/corpus/` and are not physical corpus evidence.

| File | Bytes | SHA-256 | Classification and reason |
|---|---:|---|---|
| `ADM-S50-blank.png` | 337,659 | `7cc4a739b688021000ad153c3138b7bf99f4bf3f27c2d728fd6c34600f0baed1` | `LEGACY/DIGITAL`. S50 blank template asset; no P2.10 manifest, capture, labels, or custody. |
| `Zedu-OMR-25Q.png` | 290,499 | `97a4fe6f147884377079cd5f9a890241b5082220118440c77504fad79cc9ec74` | `LEGACY/DIGITAL`. 25-question example/render; no physical provenance or manifest. |
| `Zedu-OMR-M01-25Q.png` | 392,630 | `86ae5a37bfb7989b43f5e95dc5662e5081f563fcbcd19798569cbd371ec10275` | `LEGACY/DIGITAL`. M01 25-question example/render; no physical provenance or manifest. |
| `truth.csv` | 385 | `6501799876e568b1e62c3e7c81704c0f28a1197b43c6a144a61cd73b201d4ea4` | `LEGACY`. Six answer rows; references absent `sheet01.jpg` to `sheet06.jpg`; lacks evidence class, checksums, category, metadata, and independent labels. |

### 6.1 `truth.csv` detail

- Header: `image,answers`.
- Rows: 6.
- Answer tokens per row: 25.
- Referenced images: `sheet01.jpg` through `sheet06.jpg`.
- Referenced image files: **none present**.
- Manifest columns required by P2.10: **not present**.
- Independent labellers/adjudicator: **not present**.
- Status: orphaned legacy label fragment, not a corpus manifest.

## 7. Required but absent locations and values

| Requirement | Observed |
|---|---|
| `ZEDU_CORPUS_DIR` | Empty/unset |
| External physical corpus directory | Not supplied |
| `tests/corpus/manifest.csv` | Missing |
| `tests/corpus/images/` | Empty |
| Physical core images | 0/40 |
| Physical photocopy images | 0/10 |
| Physical tilted images | 0/10 |
| Physical manifest rows | 0/60 |
| Physical truth rows | 0/60 |
| Physical SHA-256 entries | 0/60 |
| Independent labeller records | 0 |
| Adjudicator records | 0 |
| Provenance review | 0 |
| Approved OD decisions | 0/13 |
| Signed institutional release | 0 |

## 8. Related P0.8 material (out of scope)

The corrected P0.8 handoff material is stored outside this repository under `D:\REA cloned apps\spikes\p0-8`. It is digital material produced to correct a prior test-sheet defect. It contains no physical captures, no P2.10 manifest, and no P2.10 labels. It does not count toward this inventory and is not P2.10 evidence.

## 9. Hash and integrity summary

| Evidence | Integrity result |
|---|---|
| Synthetic corpus manifest | SHA-256 `7bfcda756eefcac9fafd0e22414bc3075ce4732260b4b4b460c69b1cf551ac2d` |
| Synthetic corpus image hashes | 60/60 match manifest |
| Synthetic corpus distinct hashes | 60/60 unique |
| Synthetic fingerprint registry | 60 unique hashes |
| Legacy/example assets | Four SHA-256 values recorded in section 6 |
| Physical corpus | No files, no hashes, no manifest |
| Worked-exam pack | No P2.10 manifest or full hash inventory; not accepted |

Hash consistency of synthetic or digital material does not establish physical origin, consent, custody, or institutional approval.

## 10. Inventory conclusions

1. **Physical evidence is absent.** There are 0 of 60 required photographs and no physical manifest or labels.
2. **Synthetic evidence is present but ineligible.** The 60-image synthetic corpus is test-only and cannot be relabelled as physical.
3. **Digital generated evidence is present but ineligible.** The 37-file worked-exam pack is generated, 50-question, and contains apparent personal identifiers in its ground-truth data.
4. **Legacy assets are not a corpus.** The three root PNGs and `truth.csv` lack the P2.10 manifest, provenance, and labels.
5. **Governance remains blocked.** All 13 owner decisions are open, the institutional sign-off is pending, and collection release is blocked.
6. **No measurement is possible.** The gate correctly fails closed before recognition with no valid external physical corpus.

## 11. Commands and checks used

```powershell
Get-ChildItem tests/corpus -File
Get-ChildItem 'Worked exam files' -Recurse -File
Get-ChildItem tests/corpus/synthetic-governance -Recurse -File
Import-Csv tests/corpus/synthetic-governance/corpus/manifest.csv
Get-FileHash -Algorithm SHA256 ...
node --input-type=module -e "import fs from 'node:fs'; ..."
npm run corpus-gate
npm run corpus-gate -- --corpus tests/corpus/synthetic-governance/corpus --validate-only
node --input-type=module -e "import {readRealInstitutionalGate} from './tests/corpus/human-provenance.mjs'; ..."
```

No file was modified, staged, committed, pushed, or deployed. No physical capture, P3.5 work, code change, threshold change, dependency change, or Firebase change was performed.
