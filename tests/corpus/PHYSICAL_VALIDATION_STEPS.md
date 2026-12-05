# How to close the final gate (SCANNING_NOT_YET_VALIDATED)

Two sheet families are available. You can close the gate with **either**; ADM is the newest.

## 1. Print blank sheets (100% / Actual Size, plain A4, black)

**Option A — ADM S50 (recommended, newest code path):**
- File: `tests/corpus/ADM-S50-blank.png` (300-dpi, 2480x3508)
- Print 6 copies at 100% scale on A4.

**Option B — EVB-S25:**
- Run `npm run dev`, create a 25-question MCQ exam, go to Sheets, preset "Zedu Standard 25", Export PNG, print 6 copies at 100%.

Do **not** use "Fit to page". Heavy cropping of the corner markers breaks registration.

## 2. Fill them (black or dark-blue pen; one in pencil)

- Sheet 1: every answer correct per your key.
- Sheet 2: every answer wrong (pick a different option).
- Sheet 3: first half answered, second half blank.
- Sheet 4: a few faint pencil marks + heavy erasures.
- Sheet 5: two double-marks (fill two options in one question) + one crossed-out.
- Sheet 6: nearly blank (1-2 answers only).

For ADM S50 also bubble the **roll number** (5 digits) and the **Test ID** (3 digits).

## 3. Photograph / scan (200-300 DPI)

- Fill the frame; all four corner ArUco markers clearly visible.
- Avoid glare directly on bubbles; hold still.
- Minimum: >= 10 clean captures + >= 5 degraded (tilt, side-shadow, photocopy, slight blur).

## 4. Drop files here

```
tests/corpus/images/      <- all .jpg/.png captures
tests/corpus/truth.csv    <- one row per image (see format below)
```

`truth.csv` — either format works:
- per-image: `image,answers` where answers is `A,B,C,...` (`-` = blank)
- per-bubble: `image,question,option,truth` (truth 1=marked / 0=empty)

For ADM S50 the answer columns are 1-50.

## 5. Run the gate and paste the output

```
npm run corpus-gate
```

It auto-detects the sheet family from the QR (ADM M00 via the map-driven reader, else legacy EVB-S25), then reports:
- per-mark accuracy (target >= 98%)
- silent-error rate of auto-accepted marks (target <= 0.5%)
- review-route rate

Paste that output here. I will interpret it, calibrate any parameter the numbers require (Appendix A + a DECISIONS record), and close P2.10 / the v1.0 gate.
