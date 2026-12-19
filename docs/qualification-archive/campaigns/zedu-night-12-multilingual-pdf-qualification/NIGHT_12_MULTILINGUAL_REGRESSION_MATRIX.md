# Night 12 Multilingual Regression Matrix

Fixture exam: `اختبار الفيزياء / 物理测试 / Physics`, class `Class 9-A`, 10 complete results.

| # | Fixture | Expected | Class PDF | Individual PDF | Detail UI |
|---|---|---|---|---|---|
| 1 | `Alice Johnson` | English reference | Pass | — | — |
| 2 | `عائشة خان` | Arabic shaping/RTL | Characters present; page rendered | `individual-ar.pdf` | Pass |
| 3 | `李小龙` | Chinese glyphs | Exact text present | `individual-zh.pdf` | — |
| 4 | `محمد Ali Hassan` | Mixed AR/EN bidi | Characters present | — | — |
| 5 | `فاطمة 2026` | Arabic + numerals | Characters and `2026` present | — | — |
| 6 | `王小明 Wang` | Chinese + English | Characters present | — | — |
| 7 | `عبد الرحمن محمد عبد الله الحسيني الطويل` | Long Arabic wraps | Characters present | — | — |
| 8 | `欧阳娜娜·阿卜杜拉·买买提·穆罕默德` | Long Chinese wraps | Characters present | — | — |
| 9 | `Renée O’Connor–Łukasz “Ł”` | Unicode punctuation | Individual PDF generated | `individual-punct.pdf` | — |
| 10 | `Muhammad محمد 王` | Mixed scripts | Characters present | — | — |

## Coverage

- Class PDF: 3 pages, all 10 rows/cards.
- Individual PDFs: Arabic, Chinese, Unicode punctuation.
- Result detail: Arabic name rendered in browser text.
- Table header repeated by `thead`.
- No replacement characters in class extraction.
- Arabic extraction preserves characters but may expose presentation forms/visual order; exact logical-order extraction is not claimed.
- Chinese `李小龙` extracted exactly.

## Not covered

- Actual human visual approval.
- Multilingual per-student ZIP and share-card PDFs: explicitly guarded as unsupported rather than silently emitting garbled PDFs.
- Print-dialog user flow was not exercised; Playwright generated PDFs from the actual print route.
