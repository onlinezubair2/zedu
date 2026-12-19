# Night 12 PDF Independent Verification

## Artifacts

- `multilingual-class.pdf` — 3 pages, 88,009 bytes.
- `individual-ar.pdf`, `individual-zh.pdf`, `individual-punct.pdf`.
- Rendered pages: `page-english.png`, `page-arabic.png`, `page-chinese.png`, `page-mixed.png`, plus individual PNGs.

## Opening and fonts

- All PDFs open with pdf.js; header is `%PDF-`.
- `multilingual-class.pdf`: **4 embedded font files**.
- Font names: `MicrosoftYaHei-Bold`, `SegoeUI-Bold`, `SegoeUI`, `MicrosoftYaHei` (subset-prefixed).
- Arabic and CJK text do not rely on recipient-installed fonts.

## Text extraction

- English: exact.
- Simple Chinese `李小龙`: exact.
- Chinese long/mixed names: characters present after NFKC/whitespace normalization; no `U+FFFD`.
- Arabic: characters present after NFKC normalization. Extraction exposes presentation forms and may use visual order; exact logical-order extraction is not claimed.
- Accented Latin/Unicode punctuation: characters present.

## Graphical rendering

- Pages rendered through pdf.js to PNG.
- Arabic page, Chinese page, mixed page and English page are in the package.
- Automated checks can detect missing text/replacement characters, but **cannot prove Arabic shaping, RTL order, or visual clipping**. Human inspection remains required.

## Identity correctness

- Roll numbers, scores, percentages, grades and ranks are generated from the same result records and are visible in pages/extraction.
- Names map to the correct roll in the class table.

## Reopening

Generated PDFs were reopened by pdf.js for text extraction and rendering; generation and verification are independent processes.
