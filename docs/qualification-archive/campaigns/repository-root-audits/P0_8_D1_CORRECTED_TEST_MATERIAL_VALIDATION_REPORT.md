# P0.8 — D1 CORRECTED TEST MATERIAL VALIDATION REPORT

- **Date:** 2026-12-15
- **P0.8 spike:** `D:\REA cloned apps\spikes\p0-8`
- **Production code/config:** unchanged
- **Original material:** preserved with original hashes (see investigation report)
- **Correction scope:** bubble-sheet footer layout only
- **Mode:** software-only digital validation; no print, camera or physical capture
- **Status:** **CORRECTED MATERIAL DIGITALLY VALIDATED; PHYSICAL/PRINT EVIDENCE NOT RUN**

## 1. Correction

The defect is the bubble-sheet footer `.legend` at `bottom:18mm`, which overlaps
the bottom-left marker ID3 encoded cells and quiet zone.

Exact source responsible: `generate-sheets.mjs` line 113:

```css
.legend { position: absolute; left: 20mm; bottom: 18mm; font-size: 3mm; }
```

Minimal correction applied in the isolated spike by
`correct-bubble-sheet.mjs`, which reads the generated `bubble-sheet.html`,
verifies its original SHA-256, changes only that value to `bottom:8mm`, and
writes a corrected HTML/PDF/PNG with distinct names. The original generator and
original sheets were not modified.

No marker size, dictionary, ID, reserve, quiet zone, bubble position, ground
truth, recognition threshold or acceptance criterion changed.

## 2. Files and hashes

| File | SHA-256 | Size |
|---|---|---|
| `bubble-sheet-corrected.html` | `AB40F7F28055907E95426BA8CC039870BD777A9C5C11CBF849D532EB842E561A` | 6,582 B |
| `bubble-sheet-corrected.pdf` | `AA8B101491F41BB800A1BBC69FC31B4369934EA8C2E53CA09C74C4487B4D4202` | 50,453 B |
| `bubble-sheet-corrected.png` | `C6B107DFE1A096A008705AFC3E74A1B8254030CECE607198C76A356D64AE6C5D` | 100,704 B |
| `correct-bubble-sheet.mjs` | `C444537457A1F484B8092492B9EC305AA4B9C5B9CA23BD641F43641BA1FBB80D` | — |
| `analysis/validate-d1-digital.mjs` | `3B65131665EB14F329D098794FF120597BCBE8455BF46A4CB7EAA9F6773F7982` | — |
| `D1_DIGITAL_VALIDATION.json` | `BE9EA515D0B57E856AFFF75D284F53259B96C331A44D6DC625572A2CD98E3183` | — |

Original hashes remain in `P0_8_D1_DEFECT_INVESTIGATION_REPORT.md`; the original
`bubble-sheet.pdf`/`.png`/`.html` were not overwritten.

## 3. Digital validation results

All checks are software-only. `D1_DIGITAL_VALIDATION.json` contains the machine-
readable measurements.

| Check | Original bubble sheet | Corrected bubble sheet | Marker sheet | Class |
|---|---|---|---|---|
| PNG dimensions / dpi | 2481×3509 / 300.08 | 2481×3509 / 300.08 | 2481×3509 / 300.08 | VERIFIED |
| Marker IDs (Hamming) | 0:0, 1:0, 3:0, 2:0 | 0:0, 1:0, 3:0, 2:0 | 0:0, 1:0, 3:0, 2:0 | VERIFIED |
| ID3 row-5 bits (0.5 threshold) | `BBWWWBB` | `BBWWWBB` | `BBWWWBB` | VERIFIED |
| ID3 white-cell dark ratios (row 5 c2/c3/c4) | 0.09 / 0.21 / 0.20 | **0.00 / 0.00 / 0.00** | 0.00 / 0.00 / 0.00 | VERIFIED |
| ID3 right quiet-zone dark | 0.089 | 0.037 (marker-sheet baseline) | 0.037 | VERIFIED |
| ID3 bottom quiet-zone dark | 0 | 0 | 0.032 | VERIFIED |
| ID2 left quiet-zone dark | 0.016 | 0 | 0 | VERIFIED |
| Footer text y band (x31–175) | 276.20–278.85 mm | **286.20–288.85 mm** | none | VERIFIED |
| Footer vs bottom reserve (263–283 mm) | overlaps | **below reserve** | n/a | VERIFIED |
| Digital 100 mm ruler | 99.96 mm | 99.96 mm | 99.96 mm | VERIFIED (digital only) |
| Bubble decisions vs ground truth | 10/10 | 10/10 | n/a (no bubbles) | VERIFIED (synthetic) |
| PDF footer text baseline | 52.92 pt (18.67 mm from bottom) | 24.42 pt (8.61 mm from bottom) | n/a | VERIFIED |
| PDF page / dimensions | 594.96×841.92 pt (210×297 mm) | same | same | VERIFIED |
| PDF/PNG consistency | same footer x/width and marker positions | same | n/a | VERIFIED (digital) |

The corrected footer starts at y≈286.2 mm, while the bottom marker reserve ends at
283 mm; the footer is 3.2 mm below the reserve and does not touch the ID3 cells,
the ID3 quiet zone or the ID2 quiet zone.

## 4. Marker geometry and bubbles

- All four markers remain at the frozen centres: (24,24), (186,24), (186,273),
  (24,273) mm; 12 mm markers in 20 mm reserves with 4 mm quiet zones.
- Detector corners on corrected bubble sheet are identical to the marker sheet
  (IDs 0/1/3/2, Hamming 0).
- Bubble centres and filled/empty states match `bubble-ground-truth.json`
  (A C E G I filled; B D F H J empty): 10/10 digital decisions.
- The generator, dictionary and D-019/D-020 records are unchanged.

## 5. Regression checks

| Check | Result |
|---|---|
| `tests/sheet-geometry-selftest.js` | 116 assertions PASS |
| `tests/sheet-renderer-selftest.js` | 119 PASS |
| `tests/adm-reader-selftest.js` | 32 PASS |
| `tests/adm-reader-scale-selftest.js` | 71 PASS |
| `tests/scan-decoder-selftest.js` | 19 PASS |
| `tests/mark-confidence-selftest.js` | 60 PASS |
| `tests/ccimbgi-selftest.js` | 21 PASS |
| `tests/hybrid-metric-selftest.js` | 21 PASS |
| `tests/capture-gates-selftest.js` | 44 PASS |
| `npm test` | **95 suites / 5,058 assertions, 0 failures** |
| Lint / module check / build | **NOT RUN** — no production source changed |
| Physical print / camera / device | **NOT RUN** |

## 6. Limitations

- The validation is **digital only**. The 100 mm ruler is a pixel measurement, not
  a physical print-scale check.
- No printed sheet was produced; no phone camera, EXIF, lighting, printer or paper
  evidence exists.
- The corrected files are not yet wired into `capture-manifest.json`, the owner
  interface or the owner instructions. They are separate evidence artifacts.
- The original material remains on disk; do not print it for P0.8.
- The synthetic self-check’s previous PASS on the original sheet did not detect
  the footer/cell overlap; that limitation is now documented.
- No P0.8 pass, release or maturity claim is made.

## 7. Recommendation

1. Master Mind/owner review this report and the corrected files.
2. If approved, apply the one-line change in `generate-sheets.mjs` and regenerate
   the official bubble sheet, then update the owner links/manifest and record new
   hashes.
3. Do not print the original bubble sheet for P0.8.
4. Since the correction is minuted as a test-material fix only, it does not change
   the P0.8 acceptance criteria. Physical captures remain the next evidence step
   after approval.
