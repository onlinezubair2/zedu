# Night 13 Chinese and Mixed-Language Regression

## Fixtures retained

- `李小龙` — exact extraction.
- `王小明 Wang` — Chinese + English present.
- `欧阳娜娜·阿卜杜拉·买买提·穆罕默德` — long Chinese; wrapped over multiple lines, characters present.
- `Muhammad محمد 王` — Arabic + Chinese + Latin present; mixed bidi order differs on extraction.
- `محمد Ali Hassan` — Arabic + English; visual report generated, mixed extraction order differs.
- `فاطمة 2026` — Arabic + numerals; visual report generated, numeral extraction order differs.
- `Renée O’Connor–Łukasz “Ł”` — Unicode punctuation.

## Checks

- PDF class report: 3 pages, all 10 fixtures.
- Individual PDFs: Arabic, Chinese, punctuation.
- Embedded CJK/Latin fonts: Microsoft YaHei and Segoe UI subsets.
- No `U+FFFD`.
- No missing-glyph box was visible in extracted text (textual proxy only).
- Table header repeated on multipage report.
- Long names wrap; no cell overlap found by page layout.
- Marks/grades/rolls/ranks remain aligned in table order.

## Limits

- Graphical shaping/clipping still requires human visual inspection.
- Arabic mixed-direction exact extraction is not established.
- CJK generation depends on source host fonts; PDF embeds subsets for recipients.
