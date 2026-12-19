# Night 12 Multilingual PDF Inspection Checklist

Inspect on a desktop screen at 100%; no printer required.

## Files

- `multilingual-class.pdf` — 10-student, 3-page mixed-language class report.
- `page-english.png`, `page-arabic.png`, `page-chinese.png`, `page-mixed.png`.
- `individual-ar.pdf` / `individual-ar.png`.
- `individual-zh.pdf` / `individual-zh.png`.
- `individual-punct.pdf` / `individual-punct.png`.
- `multilingual-pdf.json` — extraction, embedded fonts, page mapping.
- `pdf-normalized-verification.json` — independent character/order checks.

## Human checks

1. Arabic names are joined/shaped, not disconnected letters.
2. Arabic reads right-to-left with correct word order.
3. Arabic punctuation and mixed Arabic/English order are correct.
4. Mixed Arabic + numerals: `2026` appears after the Arabic name in logical reading.
5. Chinese names show correct characters, no boxes or replacement glyphs.
6. Long Arabic and long Chinese names wrap without clipping or column spill.
7. Mixed-direction cell boundaries are clear; no text overlaps adjacent cells.
8. Marks, grades, roll numbers and ranks remain aligned with the correct student.
9. Accented Latin and Unicode punctuation render correctly.
10. Multi-page report repeats the table header and has no split rows.

## Sign-off (human only)

- Reviewer:
- Date:
- Result: Pending / Pass / Fail
- Defects:
