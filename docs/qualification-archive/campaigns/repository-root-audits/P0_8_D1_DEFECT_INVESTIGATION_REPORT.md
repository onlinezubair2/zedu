# P0.8 — D1 DEFECT INVESTIGATION REPORT

- **Date:** 2026-12-15
- **Repository:** `onlinezubair2/zedu`
- **Production root:** `D:\REA cloned apps\evalBee v2`
- **P0.8 spike:** `D:\REA cloned apps\spikes\p0-8`
- **Governing directives:** `D:\REA cloned apps\Zedu Additional steps\ZEDU_MATURITY_DIRECTIVES_v1.md`
- **Baseline HEAD:** `d7a5ebff1bd004b2481164375dcff4b3953c75d9` (working tree: only pre-existing untracked material)
- **Mode:** investigation + isolated spike correction only; no production code, recognition, dictionary, dependency, licence, Firebase or Git change
- **D1 classification:** **CONFIRMED — real footer/marker layout overlap; digital decoding still passes in this render; physical/device evidence NOT RUN**
- **P0.8 status:** remains **CONDITIONAL / EVIDENCE-BLOCKED**; no physical capture performed

> The separately referenced Claude report
> `P0_8_DIGITAL_PREPARATION_AND_PHYSICAL_EVIDENCE_GAP_REPORT.md` was **not found**
> in the repository or the searched local folders, so its exact wording was not
> inspected. D1 was independently reproduced from the actual generated material.
> This is recorded as **UNKNOWN**, not disputed.

---

## 1. Preservation and original hashes

The original test material was **not overwritten**. Corrected files use distinct
`-corrected` names.

| Original file | SHA-256 | Class |
|---|---|---|
| `bubble-sheet.pdf` | `70023CBCD29DA7FFE91A829C63B47550879036390A61F6D8CE5F2900C5446A82` | VERIFIED |
| `bubble-sheet.png` | `91202B6A630DC0E336D68E6DD1697203A558DF5B89413DA2E81EA2FA54806EB1` | VERIFIED |
| `bubble-sheet.html` | `7F79C965AA83BF289CB1C1B38361018F07A94A9F086DEFC3B0A2E10E09638B90` | VERIFIED |
| `marker-sheet.pdf` | `F45DD3EAB0968CF5B8E5924700667FF701B2D97042B79FF44478F79D53AA31D3` | VERIFIED |
| `marker-sheet.png` | `3789C3AE1069418CF88030B045D9AA6E4B2C4172C52F78D2D921CDC7C9BA2F9A` | VERIFIED |
| `marker-sheet.html` | `B73DA78F089ADB90D53CB4127DCB77AABD95CAF274982AF8A0B4410593F85856` | VERIFIED |
| `generate-sheets.mjs` | `109E737187E1E02A277A62A5664DB2D3CD1AA369F8D0AD685258910DF32598DB` | VERIFIED |
| `geometry.json` | `21B78E84E0C0787109434F3E2CD1787E02269EFD9BFBCEFA7730668BF5525594` | VERIFIED |
| `bubble-ground-truth.json` | `7B1FD2FEFE7C9F384ED46BA68E02D58F52F1191A2ACB0BD3401AF19EAB1B9CED` | VERIFIED |
| `measurements.csv` | `8A97B899E2EA54F715F690933A985E35B01C77590566F480F7A2FC0989F52899` | VERIFIED |
| `licence-audit.md` | `122C9DD74F2F9F4DE2AB2AD5357FA10D8EA31FADCD5C447DD89E04F048CC1C90` | VERIFIED |

The corrected files and scripts are listed in
`P0_8_D1_CORRECTED_TEST_MATERIAL_VALIDATION_REPORT.md`.

---

## 2. Method

1. Read `generate-sheets.mjs` and the generated bubble/marker HTML.
2. Decode the original PNGs with `fast-png` and sample actual pixels in marker
   cells, the marker reserve/quiet zones and the footer text band.
3. Extract PDF text positions with `pdfjs-dist` to locate the footer independently
   of the PNG.
4. Run the existing production `aruco-fiducials.js` bundle against the original
   PNGs and record marker IDs and Hamming distance.
5. Compare bubble-sheet and marker-sheet geometry, the ground-truth bubble
   centres, manifest, measurements and analysis expectations.
6. Reproduce the same checks on a corrected copy only after confirming the defect.

All numeric checks are **software-only**; they do not establish print, camera or
physical-sheet recognition.

---

## 3. D1 findings

### 3.1 Exact marker ID 3 boundary

The generator places marker ID 3 on the frozen corner geometry:

- SVG display box: `16.285714mm` left/top, `15.428571mm` square;
- the 7×7 black marker occupies **x = 18.00–30.00 mm**, **y = 267.00–279.00 mm**;
- the 20 mm reserve is **x = 14–34 mm**, **y = 263–283 mm**;
- the required 4 mm quiet zone is therefore the white band around the 12 mm
  marker inside that reserve.

`geometry.json` and both sheets use the same centres and dimensions; the
detector returns identical marker corners on both sheets (0/1/3/2, Hamming 0).

### 3.2 Footer text extent

The bubble-sheet footer is the `.legend` line:

`Bubble sheet: Q1, options A-J, five filled (A C E G I) and five empty (B D F H J). Ground truth: bubble-ground-truth.json.`

- CSS: `.legend { left: 20mm; bottom: 18mm; font-size: 3mm; }`.
- PDF text position: x = 20.0 mm, baseline y = 18.67 mm from the page bottom,
  width = 448.21 pt (≈158.1 mm); the text ends at x ≈178.1 mm.
- PNG text bbox (excluding the marker itself): y = **276.20–278.85 mm**,
  x = 20–177.8 mm.

### 3.3 Intersection with the marker

The footer is painted after the markers and therefore overlays them.

| Region | Original bubble sheet | Marker-only sheet | Corrected bubble sheet |
|---|---|---:|---:|
| ID3 7×7 cell bits at 0.5 threshold | `BBWWWBB` (row 5) | `BBWWWBB` | `BBWWWBB` |
| ID3 white-cell dark fraction (row 5, c2/c3/c4) | **0.09 / 0.21 / 0.20** | **0.00 / 0.00 / 0.00** | **0.00 / 0.00 / 0.00** |
| ID3 right quiet-zone dark fraction (x30–34, y267–279) | **0.089** | 0.037 | 0.037 |
| ID3 bottom quiet-zone dark fraction (x18–30, y279–283) | 0 | 0.032 | 0 |
| ID2 left quiet-zone dark fraction (x176–180, y267–279) | **0.016** | 0 | 0 |
| Footer text y band | **276.20–278.85 mm** | none | **286.20–288.85 mm** |

The footer therefore intersects:

- the **bottom encoded row** of ID3 (the three white cells at row 5, c2–c4),
  adding 9–21% dark pixels to cells that must be white;
- the **ID3 right quiet zone** and reserve;
- slightly the **ID2 left quiet zone** (1.6% dark).

The overlap is **real**, not a visual artifact.

### 3.4 Does it affect decoding?

**Software-only digital result:** the existing detector still returns all four
IDs on the original bubble PNG:

`0:0 1:0 3:0 2:0` (ID:Hamming distance), with identical corners to the marker
sheet. The cell dark fractions remain below the 0.5 bit threshold, so this
particular high-resolution render still decodes ID3.

This does **not** make the defect harmless:

- the marker cells are no longer pristine; two white cells carry 20–21% dark
  pixels;
- the required quiet zone is partially occupied;
- the existing synthetic self-check only checks IDs/bubbles and is not sensitive
  to this quiet-zone/cell contamination;
- print, ink spread, camera blur, lower resolution or lighting could push a cell
  across the decision threshold. That physical risk is **NOT RUN**.

### 3.5 Origin

**Generator/layout, not PDF rendering.** The same footer position appears in:

- the generated HTML/CSS (`.legend bottom:18mm`, `generate-sheets.mjs:113`);
- the PNG pixels (y276.2–278.85 mm);
- the PDF text transform (baseline 52.92 pt = 18.67 mm from the bottom).

The PDF is not introducing a separate shift; it reproduces the HTML layout.

### 3.6 Marker sheet versus bubble sheet consistency

Both sheets use the same marker centres, 12 mm markers, 20 mm reserves, 4 mm
quiet zones and ARUCO dictionary. The detector returns the same corners on both.
The marker-only sheet has no footer and its ID3 cells are clean. The defect is
specific to the bubble-sheet footer, not the shared marker geometry.

---

## 4. Related digital materials

| Item | Finding | Class |
|---|---|---|
| `capture-manifest.json` | Current workflow metadata: `captures: []`; two historical `synthetic_self_check` entries (marker/bubble); no physical captures; current SHA-256 `78DF76D72F2584497C8A63F3AC9F5DB2EB28F21F4E210F1F72C03C7F4AF15959` | VERIFIED |
| `bubble-ground-truth.json` | 10 bubbles A–J; five filled (A C E G I); centres/radius consistent with `geometry.json` | VERIFIED |
| `measurements.csv` | Two synthetic rows; original bubble reports IDs 0–3, 10/10 bubbles; physical numbers absent | VERIFIED |
| Analysis scripts | Synthetic harness measures markers/residual/DPR/bubbles; does not detect footer overlap | VERIFIED |
| Owner interface | Links to original `bubble-sheet.pdf`/`.png`; no corrected link yet | VERIFIED |
| `owner-state.json` | Exists with `provenanceConfirmed: true` from prior workflow testing; checklists false; no captures. This is local test state, not evidence; reset/toggle before an owner run so the provenance confirmation is explicit. | VERIFIED |
| D-019 | ARUCO dictionary + `Dictionary.generateSVG` recorded; unchanged by D1 | VERIFIED |
| D-020 | `RETAIN_CONDITIONAL`; licence-audit JSON/MD present; unchanged by D1 | VERIFIED |
| Licence audit | AForge POSIT/LGPL notice finding preserved; no change | VERIFIED |
| Claude report | Not found in the working tree/search | UNKNOWN |

The corrected sheet is **not** in `capture-manifest.json` and is not yet wired
into the owner interface. It is a separately identified validation artifact.

---

## 5. Correction decision

**Correction is justified** as a test-material layout fix. It does not change:

- marker IDs, dictionary or generator;
- marker 12 mm size, 20 mm reserve or 4 mm quiet zone;
- bubble positions, ground truth or acceptance criteria;
- recognition thresholds or production code.

Minimal correction: move the `.legend` from `bottom:18mm` to `bottom:8mm` in the
bubble-sheet source, placing the footer below the bottom marker reserve while
keeping it on the page. The original files remain intact; the corrected files and
validation are documented in
`P0_8_D1_CORRECTED_TEST_MATERIAL_VALIDATION_REPORT.md`.

**Do not print or capture from the original bubble sheet for P0.8 until Master
Mind reviews the corrected material.** The marker sheet is unaffected by this
defect.

---

## 6. Stage status

| Item | Status |
|---|---|
| D1 layout defect | **CONFIRMED** |
| Digital decode on original render | **PASS (IDs 0–3, Hamming 0)**, but marker cells/quiet zone contaminated |
| Physical print/camera effect | **NOT RUN / EVIDENCE-BLOCKED** |
| Correction | **IMPLEMENTED in isolated spike; validation described separately** |
| Original files | **Preserved with unchanged hashes** |
| Production code/config | **Unchanged** |
| P0.8 overall | **CONDITIONAL** — real-device/physical evidence still absent |
| Release claim | **None** |

No physical capture was started. No P0.8 pass is claimed.
