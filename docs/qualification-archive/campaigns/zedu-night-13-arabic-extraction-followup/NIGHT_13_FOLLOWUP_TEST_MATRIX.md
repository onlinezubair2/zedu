# Night 13 Follow-up — Arabic Extraction Test Matrix

Evidence: `test-results/extraction-matrix.json`, `pdfjs-extraction.json`, `search-behaviour.json`, `candidate-bdi-extraction.json`.

| Fixture | Logical input | PyMuPDF exact | pdf.js exact | Baseline search |
|---|---|---|---|---|
| Short Arabic | `عائشة خان` | Yes | No | Yes |
| Long Arabic | `عبد الرحمن محمد عبد الله الحسيني الطويل` | No | No | No |
| Arabic + English | `محمد Ali Hassan` | No | No | No |
| Arabic + numerals | `فاطمة 2026` | No | No | No |
| Arabic + Chinese + English | `Muhammad محمد 王` | Yes | No | Yes |
| Chinese short | `李小龙` | Yes | Yes | Yes |
| Chinese + English | `王小明 Wang` | Yes | No | Yes |
| Chinese long/punctuation | `欧阳娜娜·阿卜杜拉·买买提·穆罕默德` | Yes | No | Yes |
| Accented/punctuation | `Renée O’Connor–Łukasz “Ł”` | Yes | Yes | Yes |

## Extractor behaviour

- **PyMuPDF 1.28.2**: Arabic-only and Chinese exact; mixed/numerals/long ligature not exact.
- **pdf.js legacy**: only 2 of 9 fixtures exact; Arabic is usually presentation-form/visual order.
- **PDF ToUnicode**: Segoe UI CMaps contain 25 presentation-form mappings and one `FDF2` ligature per font; CJK maps are direct.

## Candidate experiment (not adopted)

A DOM `bdi` per token plus disabling `liga/rlig` made PyMuPDF exact for all 9 fixtures and restored search hits for the failing cases. It still failed exact extraction in pdf.js and changed mixed-direction layout. It is evidence for a future text-layer design, not a safe production repair.

## Visual vs logical

- Visual rendering: supported by Chromium and embedded fonts; human approval pending.
- Logical extraction: **not reliable across viewers**; do not claim universal copy/search fidelity.
- Search: PyMuPDF search followed its reconstructed order; pdf.js extraction remained visual.
