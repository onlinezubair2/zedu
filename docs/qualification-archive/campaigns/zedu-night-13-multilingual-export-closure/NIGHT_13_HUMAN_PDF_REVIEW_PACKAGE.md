# Night 13 Human PDF Review Package

Directory: `pdf-package/`.

## Contents

- `multilingual-class.pdf` — 3-page mixed-language class report.
- `individual-ar.pdf` — Arabic individual report.
- `individual-zh.pdf` — Chinese individual report.
- `individual-punct.pdf` — accented Latin/Unicode punctuation.
- `page-english.png`, `page-arabic.png`, `page-chinese.png`, `page-mixed.png`.
- `individual-ar.png`, `individual-zh.png`, `individual-punct.png`.
- `arabic-extraction.json` — independent PyMuPDF extraction.
- `multilingual-pdf.json` — font inventory/page map.
- `pdf-normalized-verification.json` — character coverage/order.

## Checklist

1. Arabic glyphs are joined and read right-to-left.
2. Mixed Arabic/English/numerals read correctly and punctuation is placed correctly.
3. Chinese glyphs are complete, no boxes/replacement glyphs.
4. Long Arabic/Chinese names wrap without clipping or column spill.
5. Multi-page table repeats headers; no row splits.
6. Marks, grades, rolls and ranks align with the correct identity.
7. Unsupported multilingual ZIP/share/relay are understood as restrictions, not silent failures.

## Approval

**Pending.** Automated extraction and rendering do not constitute human visual approval.
