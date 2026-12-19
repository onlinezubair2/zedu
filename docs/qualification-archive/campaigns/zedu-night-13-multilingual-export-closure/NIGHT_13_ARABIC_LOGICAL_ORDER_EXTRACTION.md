# Night 13 Arabic Logical-Order Extraction

## Independent extractor

**PyMuPDF 1.28.2** (independent of Chromium/pdf.js).

## Fixtures

- `عائشة خان`
- `محمد Ali Hassan`
- `فاطمة 2026`
- `عبد الرحمن محمد عبد الله الحسيني الطويل`
- `Muhammad محمد 王`
- Exam title `اختبار الفيزياء / 物理测试 / Physics`

## Results

| Fixture | Exact logical string found | Observation |
|---|---|---|
| `عائشة خان` | **Yes** | Correct logical Arabic name |
| `李小龙` | **Yes** | Exact Chinese |
| `محمد Ali Hassan` | No | Extraction reorders/splits mixed-direction runs (`Ali محمد Hassan`) |
| `فاطمة 2026` | No | Numerals appear before/after differently from the input logical order |
| `عبد الرحمن محمد عبد الله الحسيني الطويل` | No | `الله` is extracted through a presentation ligature (`هللا`/`ﷲ`) |
| `Muhammad محمد 王` | Yes in class text, but bidi order differs from input | Mixed script order not guaranteed |
| `Renée O’Connor–Łukasz “Ł”` | Yes | Unicode punctuation text present |
| `王小明 Wang` | Yes | Chinese/Latin text present |

## Copy/search

- PyMuPDF search for `عائشة خان` returns hits.
- Mixed-direction exact search is unreliable.
- Visual glyph order must not be confused with logical text order.

## Limitation

Chromium's PDF text mapping preserves Arabic characters but exposes presentation forms/visual run order for mixed text. Exact logical-order extraction for mixed Arabic/Latin/numerals and long Arabic ligatures is **not established**. No manual string reversal was used to manufacture results.

## Recommendation

Do not claim complete Arabic logical-order extraction. If copy/search fidelity is release-critical, add a PDF text layer with correct Unicode/ActualText mapping or choose a renderer that emits logical Arabic Unicode maps.
