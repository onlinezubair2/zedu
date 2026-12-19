# Night 11 PDF Human Inspection Package

Directory: `pdf-package/`.

## Contents

- 63-page class PDF: `large-class.pdf`.
- Rendered first page: `largeFirst.png`.
- Representative middle/dense page: `largeMiddle.png` (page 32).
- Final page: `largeLast.png` (page 63).
- Long Latin + Unicode PDF: `unicode-longname.pdf`.
- Unicode/long-name first page: `unicodeFirst.png`.
- Cross-check exports: `results.pdf`, `results.json`, `results.csv`, `results.xlsx`.
- Independent text/render JSON: `independent-text-and-render.json`.
- Desktop checklist: `INSPECTION_CHECKLIST.md`.

## Independent findings

- Large PDF: 63 pages.
- First/middle/final text extraction succeeded.
- Long Latin name `Muhammad Abdul Rahman Siddiqui-Worthington the Third` is present in extractable text and fits the table.
- Accented Latin text is extracted but not faithfully rendered.
- Arabic `عائشة خان` and Chinese `李小龙` extract as garbled glyphs (`þåþŽ...`, `gN\ ...`). This is a software PDF font defect.

## Human checklist

Use `INSPECTION_CHECKLIST.md` at 100% screen scale. No printer required.

**Human approval has not been obtained.**
