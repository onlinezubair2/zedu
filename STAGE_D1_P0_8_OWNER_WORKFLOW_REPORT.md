# STAGE D1 — P0.8 Owner Workflow and Licence Resolution Report

- **Date:** 2026-12-14
- **Repository:** `onlinezubair2/zedu`
- **Branch:** `main`
- **Baseline HEAD:** `90a299265bbcdbc1aef26aaba1ebc1d96fa34e61`
- **Experiment:** `D:\REA cloned apps\spikes\p0-8` (outside the repository)
- **Classification:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS**
- **Commit/push:** none
- **Production code/dependencies changed:** none

---

## 1. What changed

1. **D-020 licence resolution** — the AForge-derived files were identified, their
   actual use was traced, and the disposition was refined to
   **RETAIN_CONDITIONAL** (runtime build clear; source-distribution/legal review
   pending). No notice was removed, no policy/checker changed, no dependency
   replaced.
2. **Capture-requirement reconciliation** — the 12-per-phone figure is
   documented as **2 printer/paper setups × 2 lighting × 3 captures**. One setup
   yields 6/phone and is explicitly INCOMPLETE; it cannot pass the 11-of-12
   criterion.
3. **Nontechnical Windows workflow** — `START-P0-8.cmd` launches a local browser
   workflow (`owner-server.mjs` + `owner/`) that handles printing checkboxes,
   device details, photo import, missing/duplicate/invalid detection, SHA-256,
   assignment, analysis and a readable result page. The owner never opens a
   terminal, JSON or CSV.
4. **Validation** — a synthetic-fixture TEST MODE run exercised the launcher and
   the full workflow (27 checks, all pass). Synthetic fixtures are excluded from
   physical evidence and cannot produce PASS.

No production recognition code, geometry, dictionary, threshold, dependency,
security control, P2.10/P3.5 scope, or trust-anchor policy was changed. Nothing
was committed or pushed.

---

## 2. D-020 licence findings and recommendation

### 2.1 Package evidence

- Tarball: `js-aruco2-2.0.0.tgz`
- SHA-256: `CA2FE6599C160D3EEC93F54E109BDDE2548520F3692DD7DAFBF422E3DF4823AB`
- `LICENSE.txt` SHA-256:
  `1A304E21BCE4169C8BD6DAC5AA8AAE843BBB9D8A5193FBE50AB8D64242A0D76C`
- 28/28 package files scanned; vendored `package/` is byte-identical to the
  tarball.

`LICENSE.txt` bundles: MIT (js-aruco2/js-aruco), BSD (ArUco), BSD (OpenCV),
**LGPL-3.0 (AForge.NET)** and MIT (StackBoxBlur).

### 2.2 Which files relate to AForge

| File | Relationship | Used by the app? |
|---|---|---|
| `src/aruco.js` | No AForge; requires only `./cv`; MIT header | **Yes** — the app uses `AR.Detector`/`AR.Marker`/`AR.Dictionary` |
| `src/cv.js` | MIT header; OpenCV-derived algorithms (BSD notice) | **Yes** — imported by `aruco.js` |
| `src/svd.js` | MIT header; SVD helper | Only by `posit1.js`/`posit2.js` |
| `src/posit1.js` | References AForge POSIT; requires `./svd` | **No** |
| `src/posit2.js` | References `aforgenet.com` POSIT; requires `./svd` | **No** |
| dictionaries | OpenCV/ArUco BSD-derived code lists | **Yes** (ARUCO list) |

Evidence: `aruco.js` has exactly one `require` (`./cv`); `cv.js` has none;
`posit1.js`/`posit2.js` require `./svd`; nothing in the package imports
`posit1.js`/`posit2.js`; the production chunk
`dist/assets/aruco-C9kJXJWv.js` (26,129 bytes) contains no `AForge`,
`aforgenet`, `POSIT`, `posit` or `svd` strings.

### 2.3 Distribution implications

- **Built app (`dist/`)**: only the MIT/BSD detector path is shipped. No
  AForge-derived code is present.
- **Source package / repository `package/` / npm tarball**: includes
  `posit1.js`, `posit2.js`, `svd.js` and the LGPL-3.0 text. AForge/LGPL
  notice/source/relink questions therefore remain for source distribution.
- `npm run check-licenses` reports 662 components within the allow-list from
  package metadata; it does **not** inspect bundled notices. It was not weakened
  and is not evidence of an LGPL-free package.

### 2.4 Recommendation and final status

- **Retain js-aruco2 for the current runtime build** with its complete
  `LICENSE.txt` notice. The application does not import or bundle the
  AForge-derived POSIT files.
- **Do not claim legal clearance.** Before v1.0, choose one and record it:
  1. specialist legal review of the bundled AForge notice and source-distribution
     treatment; or
  2. a trimmed source distribution containing `aruco.js`, `cv.js`, the
     dictionaries and the remaining notices, excluding
     `posit1.js`/`posit2.js`/`svd.js`; or
  3. `@techstark/opencv-js` (Apache-2.0) under the D-019 OpenCV.js trigger and its
     8–10 MB WASM budget.
- **Final status: RETAIN_CONDITIONAL.** Runtime is clear; source distribution and
  legal interpretation remain. No notice was suppressed, no package replaced, no
  policy/checker changed.

Unresolved legal questions: whether the AForge notice applies to the MIT-declared
`posit2.js` port or only to the referenced AForge article; whether distributing
the unmodified source package satisfies LGPL-3.0 notice/source/relink
obligations.

---

## 3. Exact capture requirements (reconciled)

| Item | Requirement | Source |
|---|---|---|
| Phones | 1 × iOS Safari, 1 × Android Chrome | §4.8 |
| Lighting | window daylight, indoor tube light | §4.8 |
| Captures per condition | 3 stills | §4.8 |
| Printer setups | printer 1 and, where available, printer 2 / second paper stock | §4.8 |
| Captures per phone | **12** = 2 setups × 2 lighting × 3 | §4.8 / this reconciliation |
| Total | **24** when both setups exist | §4.8 |
| Markers | four markers (IDs 0–3), 12 mm in 20 mm reserves, 4 mm quiet zone, all in frame | §4.8 |
| Bubbles | ten bubbles, five filled / five empty, layout v1 | §4.8 |
| Resolution | full-resolution still; no video frames | §4.8, D-021 |
| Capture path | `ImageCapture` or input-capture fallback | §4.8, D-021 |
| EXIF | record `createImageBitmap(..., {imageOrientation:'from-image'})` behaviour | §4.8 |
| Time box | three working days, starts at first real capture | §4.8 |

**Why 12:** the specification names two lighting conditions and three captures
per condition, which is 6. It also requires 12 per phone and 11/12 for the marker
criterion. The only combination that reaches 12 while keeping the named variables
is **two printer/paper setups**. The “second printer where available” wording is
the second setup, not permission to reduce the 11/12 denominator.

**One printer only:** 6 captures per phone, tick “Second printer/paper setup is
not available”. This is a permitted **incomplete** dataset; C1 cannot pass. It is
not FAIL and it is not PASS. Duplicating a photograph to reach 12 is prohibited;
the workflow rejects duplicate content.

---

## 4. What the owner physically does

1. Double-click `START-P0-8.cmd`.
2. Print the marker and bubble PDFs at **100% / Actual size** on printer 1 (and
   printer 2 if available).
3. Measure the printed **100 mm ruler**; reprint if scaled.
4. Tick the print/ruler boxes; enter device/printer details (or leave `unknown`).
5. Capture 12 stills per phone (2 setups × 2 lighting × 3), keeping all four
   markers in frame; no zoom/flash/filter/crop; save originals.
6. Copy the photos to the PC and import them in the browser.
7. Click **Start analysis**; read the classification and criterion table.

If only one setup exists, the browser asks for 6/phone and labels the result
INCOMPLETE.

---

## 5. Owner workflow architecture

**Launcher:** `START-P0-8.cmd` checks for Node.js and runs `owner-server.mjs`. The
server binds to `127.0.0.1:8840` and opens the default browser. No command-line
input is required.

**Server (`owner-server.mjs`):**
- serves `owner/` and the printable PDFs/PNGs/results/licence files;
- scans `originals/`, matches files by capture-ID base name (`.jpg`/`.png`
  accepted), computes SHA-256 and dimensions;
- detects missing, duplicate-content, invalid and unmatched files;
- stores device/printer/checklist state in `owner-state.json`;
- writes `capture-manifest.json` and `capture-log.csv` (owner never edits them);
- runs the existing `analysis/analyze-captures.mjs` and returns its results;
- supports a test-only `P0_8_TEST_MODE=1` that marks imports
  `synthetic_test` and displays a red TEST MODE banner; the owner never uses it.

**Browser UI (`owner/`):**
- plain-language print/ruler checklist and links to the PDFs;
- device/printer/capture-path form (no invented values; `unknown` allowed);
- drag/drop or file-picker import;
- capture matrix with thumbnails, dimensions and SHA-256 prefix;
- unmatched-file assignment dropdown;
- “Start analysis” button and a readable classification/criteria table;
- separate **synthetic self-check** panel (never device evidence);
- licence status panel and full `licence-audit.md` link.

**Safety:** local-only, no external upload; originals are written with
`wx` (never overwritten) and never modified; SHA-256 verified; duplicates and
invalid files block analysis; synthetic/test rows are excluded from C1–C3.

---

## 6. What the owner sees after importing

- A status pill: `INCOMPLETE — n/24 captures`, `Action needed — duplicate files`,
  `Action needed — invalid files`, or `READY — 24/24`.
- A capture matrix grouped by phone · printer · lighting, with a green dot and
  dimensions/SHA prefix for each imported capture and a grey “missing” dot
  otherwise.
- An **Unmatched files** list with an assignment dropdown for any photo whose
  name does not match a required slot.
- On analysis: a classification plus a criterion table (markers, reprojection,
  bubbles, licence, dictionary), real-vs-synthetic counts, and a link to
  `results.md`. INCOMPLETE is distinct from FAIL.

---

## 7. Validation (synthetic fixtures, TEST MODE)

Command: `node owner/validate-workflow.mjs` (starts the real launcher with
`P0_8_TEST_MODE=1`, `P0_8_NO_OPEN=1`).

**27/27 checks passed**, including:

- launcher exists and the owner page loads with no script errors;
- 24 capture slots rendered; status starts INCOMPLETE; TEST MODE banner visible;
  licence panel shows RETAIN_CONDITIONAL;
- marker/bubble synthetic uploads accepted; unmatched upload accepted;
- a different file with an expected name is accepted, then its duplicate content
  is detected and analysis is blocked;
- an invalid image is rejected before storing;
- an unmatched file assigns to a missing slot;
- accepted files keep their SHA-256;
- analysis stays blocked until the owner ticks the “original phone photographs”
  provenance declaration, then becomes enabled;
- analysis runs through the UI API;
- **physical evidence count is 0**, `synthetic_test` rows are counted separately,
  and missing real captures produce **CONDITIONAL**, never PASS;
- `results.md` is produced;
- original marker/bubble uploads are byte-unchanged.

Every test file is restored afterwards: `originals/` is empty,
`capture-manifest.json` has 0 captures + 2 synthetic self-check entries, and the
canonical `results.md` is the CONDITIONAL report.

---

## 8. Regression

| Check | Result |
|---|---|
| Targeted marker/reader/bubble/capture suites | 119 + 32 + 29 + 44 + 60 + 19 assertions PASS |
| `npm test` | **95 suites / 5,058 assertions, 0 failures** |
| `npm run lint` | 0 errors/warnings |
| `npm run check` | 133 modules resolve |
| `npm run build` | green (66 SW files, 3,066 KB) |
| `npm run check-licenses` | 662 components (metadata check; does not detect the bundled LGPL notice) |
| `git diff --check` | clean (CRLF advisory warnings only) |
| Owner workflow validation | 27/27 PASS (synthetic TEST MODE) |

No production source file was changed by this work.

---

## 9. Deliverables

External (`D:\REA cloned apps\spikes\p0-8`):
`START-P0-8.cmd`, `owner-server.mjs`, `owner/index.html`, `owner/styles.css`,
`owner/app.js`, `owner/validate-workflow.mjs`, `OWNER_QUICK_START.md`,
`device-instructions.md`, `licence-audit.md`, `licence-audit.json`, `results.md`,
`README.md`, `SHA256SUMS.txt`, plus the existing sheets/geometry/manifest/log/
analysis scripts.

Repository: this report, `PROGRESS.md`, `Work_Log.md`, `docs/CHECKS.md`,
`README.md`, `docs/limitations.md`, `DECISIONS.md` (D-089).

---

## 10. Remaining external dependencies

1. Owner physical captures: 24 originals (or 12 if only one setup), device
   metadata, capture-path/EXIF record.
2. Owner printer/paper evidence and 100 mm ruler verification.
3. D-020 source-distribution/legal decision before v1.0.
4. P0.8 remains outside P2.10/P3.5/M3; no physical corpus or institutional
   approval exists.

---

## 11. Final status

**P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS.**

- C1 marker recognition: **NOT RUN**.
- C2 reprojection: **NOT RUN**.
- C3 bubble recognition: **NOT RUN**.
- C4 licence: **CONDITIONAL** (runtime clear; source/legal pending).
- C5 dictionary: **PASS (recorded)**.

The owner can now complete the remaining physical work without technical
knowledge. Synthetic evidence still cannot satisfy P0.8.


