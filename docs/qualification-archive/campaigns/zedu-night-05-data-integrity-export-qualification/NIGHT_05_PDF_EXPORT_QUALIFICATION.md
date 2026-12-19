# Night 05 PDF Export Qualification

## Defect found

The class-results table truncated cells by character count. PDF text extraction showed:

- `000…` instead of six-digit rolls
- `Muhammad A…` and similar truncated names

## Repair

`drawTable` now measures rendered text with `doc.getTextWidth()` and reduces font size until the cell fits; it only applies an ellipsis if even the minimum size cannot fit. A later independent extraction reports **0 ellipsis characters**.

## Verification

Independent parser: pdfjs-dist.

- PDF: 11 pages, valid PDF structure.
- Complete expected results: 9.
- All 9 rolls found in PDF text.
- All 9 full student names found.
- Sample table now shows `000104`, `Muhammad Ali`, `Siobhán O'Brien`, full percentages/grades.
- Leading zeros preserved.
- Unicode names render in extracted text.

## Not qualified

- Page rendering to images and visual clipping/overlap inspection.
- Page-break critical-label separation examination.
- Desktop PDF viewer reopen.
- Empty/long-report visual stress.

## Classification

PDF **text and content**: PASS. Visual/page-break desktop qualification: **PARTIAL**.