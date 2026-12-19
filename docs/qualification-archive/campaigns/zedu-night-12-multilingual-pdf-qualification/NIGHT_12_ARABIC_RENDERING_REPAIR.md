# Night 12 Arabic Rendering Repair

## Repair

- Multilingual class/individual downloads use `/results/print`.
- Name cells use `dir="auto"` and `unicode-bidi: plaintext`; the browser performs contextual Arabic shaping, RTL ordering and bidi.
- No Arabic string is manually reversed for rendering.
- Long names use `overflow-wrap: anywhere` and avoid row splitting.
- Mixed Arabic/Latin/numerals are kept as a single text node so the browser's bidi algorithm can order them.

## Test strings

- `عائشة خان`
- `محمد Ali Hassan`
- `فاطمة 2026`
- `عبد الرحمن محمد عبد الله الحسيني الطويل`
- Exam title `اختبار الفيزياء / 物理测试 / Physics`
- Mixed `Muhammad محمد 王`

## Evidence

- Generated `multilingual-class.pdf` (3 pages) and `individual-ar.pdf` (1 page).
- Embedded font file objects: 4; embedded names include `SegoeUI` and `MicrosoftYaHei` subsets.
- Arabic characters are present in extracted text after NFKC normalization.
- Extraction exposes presentation forms/visual order (typical for Arabic PDF text); exact logical-order equality is not claimed.
- Result detail displays `عائشة خان` correctly as browser text.
- Rendered Arabic page image: `pdf-package/page-arabic.png`, `individual-ar.png`.

## Limits

Visual shaping/bidi correctness still requires the human checklist. Exact Arabic copy/paste extraction is not proven; character coverage is.
