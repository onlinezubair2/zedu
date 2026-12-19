# P0.8 — Owner Quick Start

> **D1 corrected material:** print `marker-sheet.pdf` and
> `bubble-sheet-corrected.pdf`. The original `bubble-sheet.pdf` / `.png` is
> superseded and must **not** be printed or used for physical capture. Full
> handoff: `P0_8_CORRECTED_MATERIAL_OWNER_HANDOFF_GUIDE.md`.

You do **not** need PowerShell, Node.js commands, JSON or CSV editing.

## 1. Start

Double-click **`START-P0-8.cmd`** in `D:\REA cloned apps\spikes\p0-8`.

A browser window opens at `http://127.0.0.1:8840/`. Keep the small black window open
while you work; close it when you are finished.

## 2. Print

In the browser, open **`marker-sheet.pdf`** and **`bubble-sheet-corrected.pdf`** and print both
at **100% / Actual size** (no “fit to page”).

Measure the printed **100 mm ruler** with a physical ruler. It must be 100 mm. If
not, fix the printer scaling and reprint.

Tick the print/ruler boxes in the browser. If you do not have a second printer or
second paper stock, tick **“Second printer/paper setup is not available”**. The
browser will then ask for 6 captures per phone instead of 12, and the final report
will say INCOMPLETE — the 11-of-12 criterion cannot pass with only one setup.

## 3. Photograph

Use **both phones**: one iOS Safari phone and one Android Chrome phone.

For each phone, each printer setup, and each lighting condition (**window daylight**
and **indoor tube light**), take **three stills**:

- 2 setups × 2 lighting × 3 = **12 captures per phone**
- 2 phones = **24 captures** total when both setups exist.

Keep all four corner markers inside the frame. No zoom, flash, filter, crop or
enlargement. Save the original files unchanged.

The browser shows the exact file names it expects. If your phone names the files
differently, import them anyway and use the **Assign** list to place each one in the
correct slot.

## 4. Import

Copy the photos from the phones to this computer. In the browser, use
**Choose files** or drag them onto the drop area.

The browser:

- stores each original unchanged in `originals/`;
- calculates the SHA-256 and image size;
- shows missing captures;
- rejects duplicate content and unreadable files;
- never uploads photographs to the internet.

If a photo is HEIC, export it as a full-resolution JPEG or PNG **without resizing**
and import that.

## 5. Analyse

Tick the confirmation that these are **original photographs taken on the two
phones** (not rendered sheets or screenshots), then click **Start analysis**.
Keep the window open; it can take a few minutes.

You will see a clear classification (PASS only if all five criteria are met,
CONDITIONAL when evidence is missing, FAIL when a criterion fails) and a
criterion-by-criterion table. The synthetic self-check is shown separately and is
never counted as device evidence.

## 6. If something goes wrong

- **“Node.js is required”** — install Node.js LTS from https://nodejs.org/ and
  double-click `START-P0-8.cmd` again.
- **The browser does not open** — open `http://127.0.0.1:8840/` manually.
- **A file is rejected** — export a full-resolution JPEG or PNG without resizing.
- **The analysis says INCOMPLETE** — some required captures are missing or only one
  printer setup exists. Complete the list and run it again.
- **The analysis says FAIL** — a real criterion failed; do not edit the result.
  Preserve the photographs and report it.

Do not edit `measurements.csv`, `results.json`, `results.md`, `capture-log.csv` or
`capture-manifest.json` by hand. The workflow writes them.


