# Night 12 Implementation Log

## Added

- `/results/print` route and `print-report-view.js`.
- Browser print layout for class and individual reports with:
  - auto direction on names and exam titles;
  - `unicode-bidi: plaintext`;
  - repeated table header;
  - long-name wrapping;
  - pending exclusion;
  - scores/grades/ranks.
- Multilingual routing: class/individual PDF buttons open the print path when a name contains Arabic/CJK.
- Guards: multilingual per-student ZIP, share-card PDF and relay delivery are blocked with a clear message instead of silently producing garbled PDFs.
- Night 12 multilingual fixture/browser verification scripts and PDF package.

## Changed

- No jsPDF English path removed.
- No new dependency or bundled font.
- No OMR or storage changes.

## Known limitations

- Multilingual per-student ZIP/share/relay remain unsupported pending a browser-side PDF renderer or embedded-font pipeline.
- Arabic text extraction exposes visual/presentation forms; visual approval is still human.
- PDF generation relies on host Arabic/CJK fonts, though output embeds subsets.
