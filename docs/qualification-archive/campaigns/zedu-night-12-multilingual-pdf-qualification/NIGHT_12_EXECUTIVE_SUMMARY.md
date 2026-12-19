# Night 12 Executive Summary

## Outcome

The original jsPDF garbled-glyph defect is repaired for **class and individual PDFs** through a Chromium print path. The multilingual package is generated and independently reopened.

Final classification: **C — APPLICATION FUNCTIONALITY QUALIFIED — RELIABILITY GAPS REMAIN.**

## Evidence

- 104/104 suites pass; check, lint, build and verify pass.
- Multilingual class PDF: 3 pages, 10 fixtures, 4 embedded font subsets.
- Individual Arabic, Chinese and Unicode-punctuation PDFs generated.
- No replacement characters; Arabic characters and Chinese names present in extraction.
- English PDFs, XLSX/CSV/JSON, review/lock export and crop lifecycle regress cleanly.
- Workspace preflight blocks Night 01–11 paths.

## Remaining

- Multilingual per-student ZIP/share/relay PDFs are guarded but unsupported.
- Arabic exact logical-order extraction is not established.
- Human visual approval pending.
- Camera and storage durability remain external.

## Historical disclosure

Night 08's 12 overwritten entries remain unrecoverable; Night 09 and Night 10 manifests were valid. No earlier workspace was written in Night 12.
