# Night 10 PDF Automated Evidence

## Evidence

- Large-class PDF: 63 pages, 60 students.
- Text extraction: 9/9 expected roll numbers/names; 0 ellipsis.
- Rendered with Chromium + pdfjs.
- Pages 1–3: repeated header, no text overlap, no table/topic overlap.
- Result PDF text and JSON/CSV/XLSX consumer fields match 9 complete results.

## Limits

- Automated overlap detection covers text nodes and selected graphical boxes, not every possible clipping/spacing defect.
- No human visual approval.
- No print-device test, color-profile check, or font-availability test across operating systems.

## Decision

PDF generation is automated-evidence qualified; human visual acceptance remains pending.
