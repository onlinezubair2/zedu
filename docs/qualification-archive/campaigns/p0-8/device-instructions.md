# P0.8 owner capture instructions

> **D1 corrected material:** print `marker-sheet.pdf` and
> `bubble-sheet-corrected.pdf`. The original `bubble-sheet.pdf` / `.png` is
> superseded and must **not** be printed or used for physical capture. Full
> handoff: `P0_8_CORRECTED_MATERIAL_OWNER_HANDOFF_GUIDE.md`.

You do not need a command line. Double-click **`START-P0-8.cmd`** and use the
browser page it opens. This file explains what to do physically; the browser
tracks printing, capture completeness, imports, hashes and the analysis.

## 1. Print (before capturing)

1. In the browser, open **`marker-sheet.pdf`** and **`bubble-sheet-corrected.pdf`**.
2. Print both on **printer 1 / paper 1** at **100% / Actual size** (no “fit to
   page”, no scaling). Plain A4.
3. If a second printer or second paper stock is available, print a second set on
   **printer 2 / paper 2**.
4. Measure the printed **100 mm ruler** on each page with a physical ruler. It must
   be exactly 100 mm. If it is not, fix the printer scaling and reprint; a scaled
   print is invalid.
5. Tick the print/ruler checkboxes in the browser.

Use the **bubble sheet** for the captures: it contains both the four markers and
the ten bubbles. The marker-only sheet is available for a close marker check.

## 2. Exact capture requirements

| Item | Requirement | Source |
|---|---|---|
| Phones | 1 × iOS Safari and 1 × Android Chrome | §4.8 |
| Lighting | window daylight and indoor tube light | §4.8 |
| Captures per condition | 3 stills | §4.8 |
| Printer setups | printer 1 and, where available, printer 2 / second paper stock | §4.8 |
| Captures per phone | **12** = 2 setups × 2 lighting × 3 | §4.8 / D1 reconciliation |
| Total | **24** when both setups exist | §4.8 |
| Markers | all four markers (IDs 0–3) in frame, 12 mm in 20 mm reserves, 4 mm quiet zone | §4.8 |
| Bubbles | ten bubbles, five filled / five empty, layout v1 | §4.8 |
| Full resolution | keep the original still; no video frames | §4.8, D-021 |
| Capture path | `ImageCapture` or input-capture fallback | §4.8, D-021 |
| EXIF | record whether `createImageBitmap(..., {imageOrientation:'from-image'})` honours orientation | §4.8 |

**Reconciliation of the 12-per-phone requirement:** §4.8 names two lighting
conditions, three captures per condition, and 12 captures per phone. The only
combination that both reaches 12 and keeps the named variables is **two
printer/paper setups × two lighting conditions × three captures**. The
“second printer where available” wording is therefore treated as the second
setup, not as an optional reduction of the 11-of-12 denominator.

**If only one printer/paper setup is available:** take 6 captures per phone
(2 lighting × 3) and tick “Second printer/paper setup is not available” in the
browser. This is a permitted *incomplete* dataset. It cannot pass the 11-of-12
criterion; the result is **INCOMPLETE**, not PASS and not a fabricated substitute.
Do not duplicate the same photograph or reuse a file to reach 12.

## 3. Capture rules

- Place the sheet flat; fill about 60–80% of the frame.
- Keep all four corner markers inside the frame with margin.
- Hold the phone roughly perpendicular; small tilts are allowed.
- Tap to focus; **flash off**; no digital zoom; no filters.
- Wait for focus, hold steady, take the still.
- Do not crop, enlarge, sharpen or alter the original afterwards.
- Save originals as JPEG or PNG. If the phone produces HEIC, export a
  full-resolution JPEG/PNG **without resizing**.
- The browser expects names such as `P1-PRN1-DAY-1.jpg`. If your files differ,
  import them and use the **Assign** list; the original bytes are preserved.

### Optional phone capture page

The browser links to `capture/index.html`. It tests:

- `ImageCapture.takePhoto()` where supported;
- the input-capture fallback;
- full-resolution dimensions;
- `createImageBitmap(blob, {imageOrientation:'from-image'})`.

Camera access requires HTTPS or localhost. If you cannot serve it securely on the
phone, use the native camera app and record the capture path honestly as
`native-camera` in the browser form.

## 4. Import and analyse

1. Copy the photos from the phones to this computer.
2. In the browser, choose or drag the files.
3. The workflow stores them unchanged in `originals/`, computes SHA-256 and
   dimensions, rejects duplicates/unreadable files, and shows missing captures.
4. Fill the device/printer details in the browser (model, OS/browser version,
   capture path, printer/paper). Do not invent these values; leave them as
   `unknown` if not recorded.
5. Tick the confirmation that these are **original phone photographs**, then click
   **Start analysis**. The browser shows a clear classification and a criterion
   table. The synthetic self-check is labelled and never counted as device
   evidence.

## 5. Time box and honesty

- The three-working-day box starts with the first real capture. Record any overrun
  in `DECISIONS.md`.
- Never replace a failed capture with a synthetic render.
- Never edit the recognition thresholds, geometry, dictionary or results.
- P0.8 captures are not the P2.10 corpus and must not be uploaded to public
  services or committed to the repository.


