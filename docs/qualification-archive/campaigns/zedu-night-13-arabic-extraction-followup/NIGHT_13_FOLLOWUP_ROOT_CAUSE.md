# Night 13 Follow-up — Arabic Extraction Root Cause

## Scope

Arabic logical-order extraction only. Production Chromium PDF pipeline preserved as baseline.

## Findings

- PDFs are created by Chromium print; no jsPDF in the supported multilingual class/individual path.
- Fonts are embedded Type0/Identity-H subsets: Segoe UI for Arabic/Latin, Microsoft YaHei for CJK.
- ToUnicode CMaps are present, but Arabic glyph codes map to **presentation forms** such as `FE8E`, `FEA3`, `FECB`, `FEDF`, plus the `FDF2` Allah ligature. They do not map to a logical base-letter stream with an ActualText layer.
- PDF content order reflects visual run order. There is no logical Arabic ActualText/bidi metadata layer.
- The defect is therefore **text-encoding/PDF-text-layer**, not missing font coverage. Visual glyph mapping is complete.
- **PyMuPDF** reconstructs many presentation forms and positions into logical text; **pdf.js** preserves the content/presentation order and extracts visual/presentation forms. Extraction results are viewer-dependent.
- No safe production correction was established: a DOM `bdi` + ligature-disable candidate improved PyMuPDF exactness/search but still failed exact extraction in pdf.js and changed mixed-direction layout. It was not adopted.

## Baseline failures reproduced

- Mixed Arabic/English: `محمد Ali Hassan` extracts in a different run order.
- Arabic/numerals: `فاطمة 2026` extracts with numerals reordered.
- Long Arabic: `عبد الرحمن محمد عبد الله الحسيني الطويل` loses exact `الله` through `FDF2`.
- Arabic-only short names can extract exactly; Chinese often extracts exactly.

## Conclusion

The existing Chromium pipeline does **not reliably preserve original logical Arabic text across independent PDF extractors**. Visual output remains the supported contract. Exact copy/search requires a separate PDF text-layer/ActualText project, not a speculative font change.
