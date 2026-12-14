# STAGE D1 — P0.8 Real-Device Recognition Spike Report

- **Date:** 2026-12-14
- **Repository:** `onlinezubair2/zedu`
- **Branch:** `main`
- **Baseline HEAD:** `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61`
- **Work item:** P0.8 (existing; `04-phase-0-foundation.md` §4.8)
- **Directive:** D1
- **External experiment:** `D:\REA cloned apps\spikes\p0-8` (outside the repository)
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS**
- **Commit/push:** none

> **Superseding update (same date):** this report records the initial preparation.
> The nontechnical owner workflow and the refined D-020 disposition
> (**RETAIN_CONDITIONAL**) are in
> `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md` and D-089. The device criteria remain
> NOT RUN in both reports.

> The directive names `ZEDU_MATURITY_DIRECTIVES_v1.md`; that file is not present in
> the repository. The local B3.14 report and closure roadmap were used, together
> with §4.8. This discrepancy is recorded, not reconstructed.

---

## 1. Baseline and production safety

| Item | Value |
|---|---|
| Branch / HEAD | `main` / `90a2992` (equal to `origin/main`) |
| Pre-existing modified files | B3.14/P4.3-C documentation and code work (preserved) |
| Pre-existing untracked | B3.14/P4.3-C reports, roadmap, review material, `SESSION-2026-12-08.md`, `Worked exam files/` (preserved) |
| Production code changed by P0.8 | **None** |
| Dependencies changed | **None** |
| Recognition thresholds/dictionary frozen | **None** |
| Destructive Git operations | none |

The experiment is a throwaway folder outside the working tree and is not imported
by the app, build, service worker or deployment.

---

## 2. External evidence location and inventory

**Location:** `D:\REA cloned apps\spikes\p0-8`

A `SHA256SUMS.txt` file lists every deliverable (30 files; originals and the
extracted licence package excluded). Key artifacts:

| Artifact | Notes |
|---|---|
| `marker-sheet.pdf` / `.png` / `.html` | A4 marker sheet; PNG ~2481 × 3509 (~300.1 dpi) |
| `marker-0.svg` … `marker-3.svg` | Exact `Dictionary.generateSVG(0..3)` outputs |
| `bubble-sheet.pdf` / `.png` / `.html` | A4 marker + ten-bubble sheet |
| `geometry.json` | Marker centres/corners (mm), bubble centres, page size, distances |
| `bubble-ground-truth.json` | Five filled (A C E G I) and five empty (B D F H J) |
| `capture-log.csv` | 24 planned captures (2 phones × 2 printers × 2 lighting × 3) |
| `capture-manifest.json` | Real capture inventory (empty) + synthetic self-check entries |
| `measurements.csv` / `results.json` / `results.md` | Generated analyses |
| `analysis/aruco-bundle.js` | Throwaway esbuild bundle of production `aruco-fiducials.js` |
| `analysis/harness.html` / `harness.js` | Marker/bubble measurement harness |
| `analysis/analyze-captures.mjs` / `ingest-captures.mjs` | Analysis and ingest |
| `capture/index.html` / `capture.js` | Optional phone capture/EXIF harness |
| `licence-audit.md` / `.json` | D-020 evidence |
| `device-instructions.md` | Exact owner instructions |

The tarball SHA-256 is `CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`;
the package `LICENSE.txt` SHA-256 is
`1A304E21BCE4169C8BD6DAC5AA8AAE843BBB9D8A5193FBE50AB8D64242A0D76C`.
No original photographs exist yet.

---

## 3. Experiment inputs

### 3.1 Marker sheet

- **Dictionary:** `ARUCO` (7×7 marker, 25 information bits, 1023 codes).
- **Generator:** js-aruco2 `AR.Dictionary('ARUCO').generateSVG(0..3)`; the four
  SVGs are saved verbatim.
- **Geometry (from the production `src/services/sheet-geometry.js`):**
  - marker 12 mm × 12 mm;
  - reserve 20 mm × 20 mm;
  - quiet zone 4 mm;
  - corner centres 24 mm from each page edge;
  - centre-to-centre distances: **162 mm horizontal**, **249 mm vertical**;
  - A4 210 × 297 mm, 300 dpi.
- **Rendering scale:** the 9×9 SVG (7×7 marker + 1-cell white border) is placed at
  15.428571 mm so the black marker is exactly 12 mm; the remaining reserve gives
  the 4 mm quiet zone.
- **Print check:** a 100 mm ruler is printed on every sheet; the owner must verify
  it with a physical ruler before capture.
- **Alternative:** `ARUCO_MIP_36h12` (8×8, 36 bits, 250 codes) is available in the
  same library; it was **not** substituted.

### 3.2 Bubble sheet

- Same four markers, plus one block of ten bubbles (options A–J).
- **Layout v1:** bubble diameter 4 mm; 2 px gap at 300 dpi; pitch `49 px` =
  **4.148667 mm**; bubble centres at mm coordinates in `geometry.json`.
- **Ground truth:** A, C, E, G, I filled; B, D, F, H, J empty.
- The sheet is printed from the same HTML/PDF; nothing is hand-filled or
  post-processed.

### 3.3 Printing

No printer has been exercised yet. The owner records printer model, paper and
settings in `capture-log.csv`; a second printer is required for 12 captures per
phone. If only one printer exists, 6 captures per phone are possible and
criterion C1 cannot pass.

---

## 4. D-019 — dictionary and generator

**Recorded:** `ARUCO`, 7×7, 25 information bits, 1023 codes; generator
`Dictionary.generateSVG`; detector dictionary `ARUCO` through the production
`aruco-fiducials.js`. `ARUCO_MIP_36h12` is available but unused.

**Not frozen:** the production dictionary freeze remains pending the real-device
marker criterion. No recognition code or dictionary was changed.

**Recommendation:** retain `ARUCO` for the spike. If the real-device marker
criterion fails, evaluate the OpenCV.js trigger and, separately, whether
`ARUCO_MIP_36h12` helps; do not switch silently.

---

## 5. D-020 — package licence audit (critical finding)

**Tarball:** `js-aruco2-2.0.0.tgz`, SHA-256
`CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`.
All **28/28** files were extracted and scanned; the vendored `package/` tree is
byte-identical to the tarball (0 differences).

`LICENSE.txt` is **not** a single MIT licence. It contains:

| Component | Licence | Evidence |
|---|---|---|
| js-aruco2 / js-aruco | MIT | LICENSE lines 1–21; source headers |
| ArUco | BSD | lines 23–25 |
| OpenCV | BSD | lines 28–68 |
| **AForge.NET** | **LGPL-3.0** | lines 69–128; `posit2.js` references aforgenet.com |
| StackBoxBlur | MIT | lines 130–152 |

**D-020 result:** the clean-scan condition is **not met**. The package
`package.json` says MIT and `npm run check-licenses` reports all 662 components
within the allowed set, but that check reads package metadata rather than the
bundled notice. The checker and the general licence policy were **not** weakened.

**Disposition: UNRESOLVED.** js-aruco2 remains vendored provisionally; it is not
fully accepted. A separate decision is required before v1.0.

**Fallbacks evaluated (not adopted):**

1. Upstream `jcmellado/js-aruco` — GitHub licence API reports `Other /
   NOASSERTION`; its `LICENSE.txt` contains the **same** bundled AForge.NET
   LGPL-3.0 text. Not a cleaner fallback.
2. `@techstark/opencv-js` — Apache-2.0, clean under the allow-list, but an
   8–10 MB WASM runtime with a bundle-budget and architecture impact. It needs
   the OpenCV.js trigger and a separate decision. Not installed.

---

## 6. Analysis method

The browser harness (Chromium) loads one capture at full resolution and:

1. draws it to a canvas and obtains RGBA `ImageData`;
2. calls the production `detectMarkers(imageData, { dictionary: 'ARUCO' })`;
3. maps detected marker IDs to the known mm centres and fits a four-point
   homography (mm → pixels);
4. reports **reprojection residual** as the mean distance between the projected
   known marker corners and the nearest detected corner (16 points; the
   homography is fit on the four centres, so the corners are an overdetermined
   check);
5. reports **effective dpi** from the detected centre distance:
   `(px distance / known mm distance) × 25.4` (horizontal 162 mm; vertical
   249 mm) and scales the residual to 300 dpi;
6. applies an Otsu threshold and measures the inner dark-pixel ratio of each
   bubble (inner 70% radius), classifying `filled` at ≥0.14, `empty` at ≤0.09 and
   `review` otherwise — the production band edges.

No capture is cropped, enlarged, sharpened or otherwise altered. No threshold was
changed.

---

## 7. Synthetic self-check (software only — not device evidence)

The rendered marker and bubble sheets were analysed by the same harness:

| Capture | Markers | Residual @300 dpi | Effective dpi | Bubbles |
|---|---|---:|---:|---|
| `SYN-MARKER-01` | 0,1,2,3 correct | 0.579 px | 299.78 (h) / 299.95 (v) | n/a (marker sheet) |
| `SYN-BUBBLE-01` | 0,1,2,3 correct | 0.579 px | 299.78 (h) / 299.95 (v) | **10/10**, 0 false filled, 0 false empty |

This validates the generated geometry and the analysis pipeline. It is labelled
`synthetic_self_check` and is **not** counted toward P0.8.

---

## 8. Real-device status

| Requirement | Status |
|---|---|
| iOS Safari device | **NOT RUN** — no device/capture |
| Android Chrome device | **NOT RUN** — no device/capture |
| Two lighting conditions per phone | **NOT RUN** |
| Three captures per condition per printer | **NOT RUN** |
| Two printers / paper stocks | **NOT RUN** — no printer evidence |
| ImageCapture vs input-capture path | **NOT RUN** (capture page prepared) |
| `createImageBitmap({imageOrientation:'from-image'})` behaviour | **NOT RUN** (probe prepared) |
| Original SHA-256/dimensions | **NOT RUN** (ingest prepared) |

No measurement was invented.

---

## 9. Exit criteria

| # | Criterion | Required | Result | Status |
|---|---|---|---|---|
| C1 | Marker recognition | ≥11 of 12 captures per phone detect all four markers with correct IDs | No real captures | **NOT RUN** |
| C2 | Reprojection | ≤2 px at 300 dpi on marker-passing captures | No real captures | **NOT RUN** |
| C3 | Bubble recognition | ≥95% correct decisions across all captures | No real captures | **NOT RUN** |
| C4 | Package licence | js-aruco2 LICENSE read and package scan recorded under D-020 | Scan complete; **AForge.NET LGPL-3.0 text found**; disposition UNRESOLVED | **UNRESOLVED** |
| C5 | Dictionary | Dictionary and generator recorded under D-019 | `ARUCO` + `Dictionary.generateSVG` recorded; not frozen | **PASS (recorded)** |

P0.8 cannot be PASS: C1–C3 are unmeasured and C4 is not met.

---

## 10. OpenCV.js trigger

- The trigger is defined for a **failed P0.8 exit criterion**. No real-device
  recognition criterion has been measured, so no recognition failure has fired
  it.
- The licence issue does not by itself prove a recognition failure, but
  `@techstark/opencv-js` (Apache-2.0) is the named licence-clean fallback. Its
  8–10 MB WASM budget and architecture impact were noted; it was **not**
  installed or adopted. A licence decision and the OpenCV.js trigger evaluation
  must be recorded separately before any switch.
- No broad recognition rewrite was started.

---

## 11. Regression and production-safety checks

| Check | Result |
|---|---|
| `node tests/sheet-renderer-selftest.js` | 119 assertions PASS |
| `node tests/adm-reader-selftest.js` | 32 PASS |
| `node tests/omr-reader-selftest.js` | 29 PASS |
| `node tests/capture-gates-selftest.js` | 44 PASS |
| `node tests/mark-confidence-selftest.js` | 60 PASS |
| `node tests/scan-decoder-selftest.js` | 19 PASS |
| `npm test` | **95 suites / 5,058 assertions, 0 failures** |
| `npm run lint` | 0 errors/warnings |
| `npm run check` | 133 modules resolve |
| `npm run build` | green (66 SW files, 3,066 KB) |
| `npm run check-licenses` | 662 components (metadata check; does **not** detect the bundled LGPL notice) |
| `git diff --check` | clean (CRLF advisory warnings only) |

No production source file was changed by P0.8.

---

## 12. Evidence integrity and privacy

- The experiment distinguishes real captures (`physical_validation`, none yet),
  synthetic self-check renders (`synthetic_self_check`), derived measurements and
  ground truth.
- Each real capture will record capture ID, device/browser, lighting, capture
  method, printer/paper, original filename, dimensions, SHA-256 and timestamp.
- No student names, roll numbers or personal data are used.
- Original photographs stay in the external folder; only anonymised evidence may
  later be considered for P2.10 under its separate governance.
- P0.8 captures are **not** the P2.10 corpus.

---

## 13. Owner actions

1. Print `marker-sheet.pdf` and `bubble-sheet.pdf` at **100% / Actual size** on
   printer 1; verify the 100 mm ruler. Repeat on printer 2/paper 2 if available.
2. Capture **12 stills per phone** (iOS Safari, Android Chrome) = 2 printers ×
   2 lighting × 3, with all four markers in frame; save as
   `originals/<captureId>.jpg` exactly as in `capture-log.csv`.
3. Record device model, OS/browser version, capture path and EXIF result.
4. Run `node analysis/ingest-captures.mjs`, then
   `node analysis/analyze-captures.mjs`.
5. Review `results.md`; do not edit thresholds or results.
6. Record the three-working-day box start/finish; any overrun goes to
   `DECISIONS.md`.
7. Resolve the D-020 licence finding before v1.0 (separate decision).

---

## 14. Updated maturity status

| Item | Status |
|---|---|
| P0.8 | **Prepared / CONDITIONAL** — device evidence and C4 licence unresolved |
| P2.2 dictionary freeze | Still pending P0.8 |
| P2.10 physical corpus | Not started (governance BLOCKED) |
| P3.5 / M3 / v1.0 | Blocked by P2.10 and the licence issue |
| P4.3 / M4 | P4.3 complete; M4 still waits on D2/D3 institutional evidence |
| M5 / v1.2 | Not started |
| Zedeco | Not started; Zedu maturity precedes it (D-087) |

**P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.**

Next recommended task: **complete the physical captures and resolve D-020**, then proceed to D2 (institutional trust anchor + elevated provisioning) and D3 (P2.10).
