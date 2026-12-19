# Night 12 PDF Pipeline Root Cause

## Baseline defect

Night 11 generated class/result-card PDFs with jsPDF. The default `jsPDF` document uses a standard PDF font (Helvetica/Times/Courier, WinAnsi encoding). Arabic and Chinese code points do not map into WinAnsi, so text was written as unrelated glyphs (`þåþŽ...`, `gN\ ...`). No Unicode font was embedded, no Arabic shaping was applied, and no bidirectional algorithm was run by jsPDF.

## Actual pipeline before repair

- Class report / result card / per-student ZIP: `jsPDF` with default built-in font.
- Table and text layout: custom jsPDF drawing in `src/services/reports.js`.
- Embedded fonts: standard PDF base fonts only (not Unicode-complete).
- Arabic shaping: none.
- Bidi: none.
- CJK fallback: none.
- Browser text extraction: extracted the WinAnsi glyph mapping, not the original name.

## Repair chosen

A browser print path was added at `/results/print`:

- Chromium lays out the HTML report and performs Arabic shaping, RTL and bidi.
- The browser selects installed offline fonts: Segoe UI (Arabic + Latin) and Microsoft YaHei (CJK).
- Chromium embeds font subsets when saving/printing the PDF.
- No new runtime dependency, network access or CSP change.
- English-only PDFs continue through jsPDF; multilingual names are routed to the print path from class and individual download actions.

## Root-cause conclusion

The defect was **not merely a missing font**. Even an embedded Arabic font would still produce disconnected/reversed text unless shaping and bidi were also handled. The chosen browser renderer supplies all three (font coverage, shaping, bidi) and keeps the PDF offline/portable through embedded subsets.
