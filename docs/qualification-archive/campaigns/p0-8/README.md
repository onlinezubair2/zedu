# P0.8 real-device recognition spike — throwaway experiment

> **D1 corrected material:** print `marker-sheet.pdf` and
> `bubble-sheet-corrected.pdf`. The original `bubble-sheet.pdf` / `.png` is
> superseded and must **not** be printed or used for physical capture. Full
> handoff: `P0_8_CORRECTED_MATERIAL_OWNER_HANDOFF_GUIDE.md`.

**Location:** `D:\REA cloned apps\spikes\p0-8` (outside the Zedu repository)
**Specification:** `04-phase-0-foundation.md` §4.8
**Status:** **P0.8 CONDITIONAL — EXPERIMENT PREPARED; OWNER DEVICE EVIDENCE OR A SPECIFIC EXIT ITEM REMAINS**
**Nothing here is imported by the application, build, service worker or deployment.**

**Permanent testing policy:** image-test preparation, fixtures, import validation,
diagnosis and reporting follow `D:\REA cloned apps\evalBee v2\PROJECT_RULES.md`.
Keep synthetic, digital-reference and physical-device evidence separate; do not
ask the owner to do routine technical test preparation. Routine software testing
is AI-led; the next bounded task is P0.8-A. Physical-device validation remains a
separate final owner activity and P0.8 is not PASS.

## What this is

A throwaway experiment to test, on two real phones, whether the `ARUCO` dictionary
and js-aruco2 detector can find four 12 mm markers and read ten printed bubbles,
and to measure effective DPI and reprojection error. It also audits the
js-aruco2 package licence (D-020).

It is **not** the P2.10 corpus and must not be used as one.

## Files

| File | Purpose |
|---|---|
| `marker-sheet.pdf` / `.png` / `.html` | A4 sheet with markers 0-3 (12 mm in 20 mm reserves, 4 mm quiet zone) |
| `marker-0.svg` … `marker-3.svg` | Exact `Dictionary.generateSVG` outputs |
| `bubble-sheet-corrected.pdf` / `.png` / `.html` | **Corrected** A4 sheet for physical printing (same markers plus ten bubbles); use this |
| `bubble-sheet.pdf` / `.png` / `.html` | Original superseded sheet (footer/ID3 overlap); preserved as evidence — **do not print** |
| `bubble-ground-truth.json` | Bubble ground truth |
| `geometry.json` | Marker centres/corners in mm, bubble centres, pitch, page size |
| `capture-log.csv` | 24 planned captures (2 phones × 2 printers × 2 lighting × 3) |
| `capture-manifest.json` | Inventory consumed by the analyzer; synthetic self-check entries included |
| `measurements.csv` | Per-capture measurements (written by the analyzer) |
| `results.md` / `results.json` | Generated criterion-by-criterion results |
| `analysis/aruco-bundle.js` | Throwaway esbuild bundle of the production `aruco-fiducials.js` for the browser harness |
| `analysis/harness.html` / `harness.js` | Browser harness: detect markers, fit homography, measure bubbles |
| `analysis/analyze-captures.mjs` | Serves the folder, runs the harness over the manifest, writes results |
| `analysis/ingest-captures.mjs` | Hashes/dimensions the originals and fills the manifest |
| `capture/index.html` / `capture.js` | Optional phone capture harness (ImageCapture / input-capture, EXIF probe) |
| `licence-audit.md` / `licence-audit.json` | D-020 package evidence |
| `device-instructions.md` | Exact owner capture instructions |
| `START-P0-8.cmd` / `owner-server.mjs` / `owner/` | Nontechnical Windows launcher and local browser workflow |
| `OWNER_QUICK_START.md` | One-page owner guide |
| `owner/validate-workflow.mjs` | Synthetic-fixture workflow validation (test mode) |
| `results.md` | Final findings and criterion results |

## Reproduce

**Owner (recommended):** double-click `START-P0-8.cmd`. A local browser page opens;
print the PDFs, import the phone photos, and click **Start analysis**. No command
line, JSON or CSV editing is required.

**Technical / validation:**

```powershell
node generate-sheets.mjs                 # regenerate printable sheets
node owner/validate-workflow.mjs         # synthetic-fixture workflow test
node analysis/ingest-captures.mjs        # CLI alternative: hash/dimension originals
node analysis/analyze-captures.mjs       # CLI alternative: measure and write results
```

The analyzer starts a local static server on `127.0.0.1:8832` and drives Chromium;
it does not upload anything. The synthetic self-check uses the rendered sheets and
is labelled `synthetic_self_check`; it is software validation only.

## Current evidence state (2026-12-14)

- Printable marker and bubble sheets: **generated** (A4, ~300 dpi, PDF + PNG).
- Marker/bubble geometry: **frozen from the production `sheet-geometry.js`**.
- Dictionary: **ARUCO** (7×7, 25 information bits, 1023 codes), generated with
  js-aruco2 `Dictionary.generateSVG`; `ARUCO_MIP_36h12` is also available.
- Synthetic pipeline self-check: **PASS** — all four markers and 10/10 bubbles on
  the rendered sheets (software check only).
- Real iOS Safari / Android Chrome captures: **NOT RUN**.
- D-020 licence: **RETAIN_CONDITIONAL** — the runtime build uses only the
  MIT/BSD detector path and ships no AForge/POSIT code, but the source package
  contains the AForge-derived POSIT files and the LGPL-3.0 notice. Specialist
  legal review or a trimmed source distribution is required before v1.0; see
  `licence-audit.md`.
- Owner workflow: **validated with synthetic fixtures in TEST MODE** — upload,
  duplicate/invalid detection, assignment, SHA-256 preservation and analysis all
  pass; synthetic fixtures are excluded from physical evidence. See
  `owner/validate-workflow.mjs` and `STAGE_D1_P0_8_OWNER_WORKFLOW_REPORT.md`.

## Safety

- No production code, recognition threshold, confidence band, parameter or
  dependency was changed.
- No student names, roll numbers or personal data are used.
- Original captures stay in this external folder and are never committed.
- The owner must tick the provenance declaration (“original phone photographs”)
  before analysis. It is a human declaration, not proof of origin.
- Do not edit `measurements.csv`, `results.json` or `results.md` by hand.
