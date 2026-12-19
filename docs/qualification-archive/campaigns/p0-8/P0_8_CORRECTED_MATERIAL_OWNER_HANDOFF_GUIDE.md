# P0.8 — Corrected Material Owner Handoff Guide

**Use this guide for physical printing and capture. It supersedes the original
bubble-sheet references in the older experiment instructions.**

## Print these two files

| Use | File | SHA-256 |
|---|---|---|
| Marker sheet | `marker-sheet.pdf` | `F45DD3EAB0968CF5B8E5924700667FF701B2D97042B79FF44478F79D53AA31D3` |
| Bubble sheet | `bubble-sheet-corrected.pdf` | `AA8B101491F41BB800A1BBC69FC31B4369934EA8C2E53CA09C74C4487B4D4202` |

Optional preview PNGs:

- `marker-sheet.png` — `3789C3AE1069418CF88030B045D9AA6E4B2C4172C52F78D2D921CDC7C9BA2F9A`
- `bubble-sheet-corrected.png` — `C6B107DFE1A096A008705AFC3E74A1B8254030CECE607198C76A356D64AE6C5D`

## Prohibited

**Do not print or use `bubble-sheet.pdf` or `bubble-sheet.png`.** They are the
superseded originals; their footer overlaps the bottom-left marker ID3. They are
preserved only as evidence. The marker-only sheet is unaffected.

Do not use `bubble-sheet.html` for physical printing either; it is the original
source.

## Print

1. Open `marker-sheet.pdf` and `bubble-sheet-corrected.pdf`.
2. Print both at **100% / Actual size** (no “fit to page”, no scaling), plain A4.
3. Verify the printed **100 mm ruler** on each page with a physical ruler. If it
   is not 100 mm, fix the printer scaling and reprint.
4. If a second printer/paper stock is available, print a second set.
5. Tick the print/ruler boxes in the owner workflow.

## Capture

Use the **bubble-sheet-corrected** page (it contains the four markers and ten
bubbles). Follow the existing capture matrix:

- two phones: iOS Safari and Android Chrome;
- two lighting conditions: window daylight and indoor tube light;
- three stills per condition per printer setup;
- 12 captures per phone when both setups exist;
- all four markers in frame; no zoom, flash, filter, crop or enlargement.

If only one printer/paper setup exists, tick “Second printer/paper setup is not
available” in the workflow; the result will be **INCOMPLETE** and C1 cannot pass.

## Import and analyse

1. Double-click `START-P0-8.cmd` (or use the already-open workflow).
2. Import the original photos into `originals/`.
3. Confirm the device/printer details.
4. Tick the provenance confirmation that these are **original phone photographs**.
5. Click **Start analysis**.

The workflow reads the uploaded photo files by capture ID; it does **not** read
the printable sheet filename. The corrected sheet is the physical input; the
capture manifest’s historical `synthetic_self_check` entries still point to the
original rendered sheet and are not physical evidence.

## Evidence boundary

This guide and the corrected files are digital material. They do not prove:

- print scaling;
- marker detection on a phone;
- bubble accuracy on physical sheets;
- EXIF behaviour;
- P0.8 acceptance.

P0.8 remains **CONDITIONAL** until the real iOS/Android captures and measurements
are recorded.

## Corrected validation references

- `P0_8_D1_DEFECT_INVESTIGATION_REPORT.md`
- `P0_8_D1_CORRECTED_TEST_MATERIAL_VALIDATION_REPORT.md`
- `D1_DIGITAL_VALIDATION.json`
- `bubble-sheet-corrected.html` — `AB40F7F28055907E95426BA8CC039870BD777A9C5C11CBF849D532EB842E561A`
