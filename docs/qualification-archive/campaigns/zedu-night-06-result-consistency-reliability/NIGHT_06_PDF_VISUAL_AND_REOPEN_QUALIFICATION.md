# Night 06 PDF Visual and Reopen Qualification

## Independent parsing

- pdfjs-dist extracted text from all 11 pages.
- All 9 complete rolls and full names present.
- 0 ellipsis characters.
- 0 text items outside page bounds (`pdf-geometry.json`).
- Page table now shows full `000104`, `Muhammad Ali`, `Siobhán O'Brien` and complete scores.

## Visual inspection

A graphical page renderer was not available: the installed `canvas` native binding is missing and Chromium headless downloaded the PDF instead of displaying it. No rendered-page images were produced. Visual clipping, overlap, header repetition on multi-page tables, orphan headings and margin aesthetics are **NOT TESTED visually**.

A large 60-result PDF attempt was not completed, so multi-page table header repetition is not evidenced.

## Independent reopen

Text parser only; no desktop PDF reader was opened. Desktop compatibility remains **NOT TESTED**.

## Classification

PDF content and independent text parsing: **PASS**. Visual/large-report/desktop qualification: **PARTIAL/NOT TESTED**.